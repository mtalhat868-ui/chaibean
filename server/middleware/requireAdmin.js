const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const RevokedToken = require("../models/RevokedToken");
const LockoutState = require("../models/LockoutState");
const AdminProfile = require("../models/AdminProfile");
const { recordEvent } = require("../services/auditLogger");
const { getPasswordHash, setPasswordHash, isBcryptHash } = require("../services/passwordStore");

// Enforce minimum session secret length (at least 32 bytes/chars)
function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    const errorMsg = "FATAL SECURITY CONFIGURATION: SESSION_SECRET must be defined in server/.env with at least 32 random characters.";
    if (process.env.NODE_ENV !== "test") {
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    return "default_test_session_secret_at_least_32_characters_long_for_tests!";
  }
  return secret;
}

// 30-minute automatic session timeout enforced server-side, with 8-hour absolute max lifetime
const SESSION_DURATION_MINUTES = 30;
const SESSION_DURATION_MS = SESSION_DURATION_MINUTES * 60 * 1000;
const SLIDING_RENEWAL_THRESHOLD_MS = 10 * 60 * 1000; // Re-issue when < 10 minutes remain
const MAX_SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000; // 8 hours absolute maximum
const MAX_ATTEMPTS = 5;
const MAX_IP_ATTEMPTS = 30;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes lockout

// In-memory rate limiting map: key (ip or account) -> { count, reset, lockUntil, delayMs }
const loginAttempts = new Map();

// In-memory cache for revoked tokens: signature -> expiry timestamp
const revokedTokensMemory = new Map();

// Periodic cleanup of stale in-memory entries
setInterval(() => {
  const now = Date.now();
  for (const [key, exp] of revokedTokensMemory.entries()) {
    if (exp < now) revokedTokensMemory.delete(key);
  }
  for (const [key, data] of loginAttempts.entries()) {
    if (data.reset < now && (!data.lockUntil || data.lockUntil < now)) {
      loginAttempts.delete(key);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * Trust proxy-safe IP reader. Uses Express req.ip exclusively.
 */
function cleanIp(req) {
  const ip = req?.ip || req?.socket?.remoteAddress || "unknown";
  return String(ip).replace(/^::ffff:/, "").trim();
}

/**
 * Validates whether admin credentials are configured in the database or environment.
 */
async function passwordConfigured() {
  const hash = await getPasswordHash();
  return Boolean(hash && isBcryptHash(hash));
}

/**
 * Dummy bcrypt hash used for constant-time comparisons when username does not match.
 */
const DUMMY_HASH = "$2a$10$wE96c2w9KjA60iHjO3G7..0a2Yk0h.dF3g6Z9Qe7W1l8T0o5Z0p3q";

/**
 * Compare input password against configured bcrypt hash from DB or .env fallback.
 */
async function verifyAdminPassword(inputPassword) {
  if (typeof inputPassword !== "string" || !inputPassword) {
    await bcrypt.compare("dummy", DUMMY_HASH);
    return false;
  }

  const hash = await getPasswordHash();
  if (hash && isBcryptHash(hash)) {
    return await bcrypt.compare(inputPassword, hash);
  }

  await bcrypt.compare("dummy", DUMMY_HASH);
  return false;
}

/**
 * Constant-time dummy verification for unknown usernames to prevent timing attacks.
 */
async function dummyPasswordCheck(inputPassword) {
  await bcrypt.compare(inputPassword || "dummy", DUMMY_HASH);
}

/**
 * Sign session JWT token using strong HMAC-SHA256 with SESSION_SECRET.
 */
function signToken(username = "owner", authTime = Date.now()) {
  const secret = getSessionSecret();
  const sessionId = crypto.randomBytes(16).toString("hex");
  const now = Date.now();
  const originAuthTime = typeof authTime === "number" && Number.isFinite(authTime) ? authTime : now;
  const maxAllowedExp = originAuthTime + MAX_SESSION_LIFETIME_MS;
  const exp = Math.min(now + SESSION_DURATION_MS, maxAllowedExp);

  const payload = {
    jti: sessionId,
    sub: username,
    role: "owner",
    iat: now,
    authTime: originAuthTime,
    exp,
  };

  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64url");

  return {
    token: `${body}.${signature}`,
    expiresInMinutes: Math.max(1, Math.round((exp - now) / 60000)),
    expiresAt: new Date(exp).toISOString(),
    expiresTimestamp: exp,
    authTime: originAuthTime,
    sessionId,
  };
}

/**
 * Verify session token and check revocation status.
 */
async function readToken(token) {
  if (typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  // Check in-memory revoked cache first
  if (revokedTokensMemory.has(signature)) {
    return null;
  }

  // Check database revoked token collection if MongoDB is connected
  if (mongoose.connection.readyState === 1) {
    try {
      const revokedDoc = await RevokedToken.findOne({ tokenSignature: signature });
      if (revokedDoc) {
        revokedTokensMemory.set(signature, new Date(revokedDoc.expiresAt).getTime());
        return null;
      }
    } catch {
      // In-memory fallback on db error
    }
  }

  const secret = getSessionSecret();
  const expected = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64url");

  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const now = Date.now();
    if (payload.role !== "owner" || typeof payload.exp !== "number" || payload.exp < now) {
      return null;
    }
    if (typeof payload.authTime === "number" && now - payload.authTime > MAX_SESSION_LIFETIME_MS) {
      return null;
    }
    // Reject tokens issued before the most recent password change
    if (mongoose.connection.readyState === 1 && typeof payload.iat === "number") {
      try {
        const profile = await AdminProfile.findOne().sort({ createdAt: 1 }).select("passwordChangedAt").lean();
        if (profile?.passwordChangedAt) {
          const changedAtMs = new Date(profile.passwordChangedAt).getTime();
          if (payload.iat < changedAtMs) {
            return null;
          }
        }
      } catch {
        // Ignore DB lookup errors in mocked/offline mode
      }
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Revoke token across memory and MongoDB with TTL.
 */
async function revokeToken(token, reason = "logout") {
  if (typeof token !== "string" || !token.includes(".")) return false;
  const [, signature] = token.split(".");
  if (!signature) return false;

  const now = Date.now();
  const expiresAtMs = now + SESSION_DURATION_MS;
  revokedTokensMemory.set(signature, expiresAtMs);

  if (mongoose.connection.readyState === 1) {
    try {
      await RevokedToken.create({
        tokenSignature: signature,
        expiresAt: new Date(expiresAtMs),
        reason,
      });
    } catch {
      // Ignore duplicate key or connection errors
    }
  }
  return true;
}

/**
 * Progressive delay and lockout calculation.
 */
function getAttemptStatus(key, maxAttempts = MAX_ATTEMPTS) {
  const now = Date.now();
  const current = loginAttempts.get(key);
  if (!current) {
    return { locked: false, attemptsRemaining: maxAttempts, retryAfterSeconds: 0, delayMs: 0 };
  }

  if (current.lockUntil && current.lockUntil > now) {
    const retryAfterSeconds = Math.ceil((current.lockUntil - now) / 1000);
    return {
      locked: true,
      attemptsRemaining: 0,
      retryAfterSeconds,
      delayMs: 0,
    };
  }

  if (current.reset < now) {
    loginAttempts.delete(key);
    return { locked: false, attemptsRemaining: maxAttempts, retryAfterSeconds: 0, delayMs: 0 };
  }

  const remaining = Math.max(0, maxAttempts - current.count);
  return {
    locked: remaining === 0,
    attemptsRemaining: remaining,
    retryAfterSeconds: remaining === 0 ? Math.ceil((current.reset - now) / 1000) : 0,
    delayMs: current.delayMs || 0,
  };
}

/**
 * Record failed login attempt with progressive delay per IP or IP+username pair.
 */
async function recordFailedAttempt(key, meta = {}, maxAttempts = MAX_ATTEMPTS) {
  const now = Date.now();
  let current = loginAttempts.get(key);
  if (!current || current.reset < now) {
    current = { count: 1, reset: now + LOCKOUT_WINDOW_MS, lockUntil: null, delayMs: 0 };
  } else {
    current.count += 1;
    // Progressive delay calculation: 2s after 2, 5s after 3, 10s after 4
    if (process.env.NODE_ENV !== "test") {
      if (current.count === 2) current.delayMs = 1500;
      else if (current.count === 3) current.delayMs = 3000;
      else if (current.count >= 4) current.delayMs = 5000;
    }
  }

  if (current.count >= maxAttempts) {
    current.lockUntil = now + LOCKOUT_WINDOW_MS;
    recordEvent({
      type: "SECURITY_LOCKED",
      category: "security",
      severity: "danger",
      message: `Account or IP "${key}" locked out for 15 minutes after ${current.count} failed attempts.`,
      ip: meta.ip || "unknown",
      details: { key, attempts: current.count, userAgent: meta.userAgent },
    });
  }

  loginAttempts.set(key, current);

  // Persist per IP and per IP+username so a restart does not clear the lock.
  if (mongoose.connection.readyState === 1) {
    try {
      await LockoutState.findOneAndUpdate(
        { key },
        {
          $set: {
            count: current.count,
            reset: current.reset,
            lockUntil: current.lockUntil,
            delayMs: current.delayMs,
          },
        },
        { upsert: true }
      );
    } catch {
      // Memory copy still applies for this process.
    }
  }

  return current;
}

async function clearFailedAttempts(key) {
  loginAttempts.delete(key);
  if (mongoose.connection.readyState === 1) {
    try {
      await LockoutState.deleteOne({ key });
    } catch {
      // Ignore connection errors.
    }
  }
}

function clearMemoryLockouts() {
  loginAttempts.clear();
}

/**
 * Middleware enforcing valid 30-minute admin session.
 * The session is the HttpOnly cookie `sid`. Authorization headers are ignored.
 */
async function requireAdmin(req, res, next) {
  const token = req.cookies?.sid || "";

  const payload = await readToken(token);

  if (!payload) {
    const ip = cleanIp(req);
    if (token) {
      recordEvent({
        type: "SECURITY_UNAUTHORIZED_ACCESS",
        category: "security",
        severity: "warning",
        message: `Unauthorized or expired admin request to ${req.method} ${req.baseUrl || req.path}`,
        ip,
        details: { path: req.originalUrl },
      });
    }

    // Set Cache-Control: no-store on all admin responses
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    return res.status(401).json({
      message: "Your 30-minute admin session has expired. Please sign in again.",
      code: "AUTH_EXPIRED",
      expired: true,
    });
  }

  // CSRF protection for cookie-authenticated state-changing requests
  if (token && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const customHeader = req.headers["x-requested-with"] || req.headers["x-csrf-token"];
    if (!customHeader) {
      return res.status(403).json({
        message: "CSRF verification failed: Missing required request header.",
      });
    }
  }

  const now = Date.now();
  const authTime = typeof payload.authTime === "number" ? payload.authTime : (payload.iat || now);
  let activeExp = payload.exp;
  let activeToken = token;
  let renewed = false;

  // Sliding renewal: re-issue cookie when <10 minutes remain, up to 8h absolute maximum
  if (payload.exp - now < SLIDING_RENEWAL_THRESHOLD_MS && now + 5000 < authTime + MAX_SESSION_LIFETIME_MS) {
    const nextSession = signToken(payload.sub, authTime);
    if (nextSession.expiresTimestamp > payload.exp) {
      activeExp = nextSession.expiresTimestamp;
      activeToken = nextSession.token;
      renewed = true;
      res.cookie("sid", nextSession.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
        sameSite: "strict",
        maxAge: Math.max(1000, activeExp - now),
        path: "/",
      });
    }
  }

  req.admin = {
    role: payload.role,
    jti: payload.jti,
    sub: payload.sub,
    exp: activeExp,
    authTime,
    renewed,
    token: activeToken,
  };

  res.setHeader("X-Session-Expires", String(activeExp));
  // Prevent browser caching of sensitive admin responses
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  return next();
}

async function loadLockoutsFromDb() {
  if (mongoose.connection.readyState === 1) {
    try {
      const now = Date.now();
      const activeDocs = await LockoutState.find({
        $or: [{ lockUntil: { $gt: now } }, { reset: { $gt: now } }],
      }).lean();
      for (const doc of activeDocs) {
        loginAttempts.set(doc.key, {
          count: doc.count,
          reset: doc.reset,
          lockUntil: doc.lockUntil,
          delayMs: doc.delayMs,
        });
      }
    } catch {
      // Ignore if collection not ready
    }
  }
}

module.exports = {
  cleanIp,
  passwordConfigured,
  verifyAdminPassword,
  dummyPasswordCheck,
  signToken,
  readToken,
  revokeToken,
  getAttemptStatus,
  recordFailedAttempt,
  clearFailedAttempts,
  clearMemoryLockouts,
  loadLockoutsFromDb,
  requireAdmin,
  getSessionSecret,
  MAX_ATTEMPTS,
  MAX_IP_ATTEMPTS,
  MAX_SESSION_LIFETIME_MS,
  SLIDING_RENEWAL_THRESHOLD_MS,
  getPasswordHash,
  setPasswordHash,
  isBcryptHash,
};
