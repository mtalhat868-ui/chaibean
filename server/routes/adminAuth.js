const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { LOG_CATEGORIES, queryEnum, queryInt, queryString } = require("../utils/query");
const { overview, searchAll } = require("../services/cafeData");
const { recordEvent, getRecentLogs, getSecurityStats } = require("../services/auditLogger");
const { getProfile, updateProfile } = require("../services/profileService");
const { setPasswordHash, setAdminUsername, authenticateAdminCredentials } = require("../services/passwordStore");
const {
  cleanIp,
  passwordConfigured,
  verifyAdminPassword,
  dummyPasswordCheck,
  signToken,
  revokeToken,
  getAttemptStatus,
  recordFailedAttempt,
  clearFailedAttempts,
  requireAdmin,
  MAX_ATTEMPTS,
  MAX_IP_ATTEMPTS,
} = require("../middleware/requireAdmin");

const router = express.Router();

// Helper sleep function for progressive rate limit delay
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Admin Login
router.post("/login", async (req, res) => {
  const ip = cleanIp(req);
  const userAgent = req.headers["user-agent"] || "unknown";

  const rawUsername = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const accountKey = (rawUsername || "unknown").toLowerCase();

  // Check lockout by IP (high threshold for shared proxies) and IP+username pair (strict 5-attempt limit)
  const ipStatus = getAttemptStatus(ip, MAX_IP_ATTEMPTS);
  const pairStatus = getAttemptStatus(`pair:${ip}:${accountKey}`, MAX_ATTEMPTS);

  if (ipStatus.locked || pairStatus.locked) {
    const retryAfterSeconds = Math.max(ipStatus.retryAfterSeconds, pairStatus.retryAfterSeconds);
    recordEvent({
      type: "SECURITY_BLOCKED",
      category: "auth",
      severity: "danger",
      message: `Blocked login attempt for locked IP/account pair (IP: ${ip}, Account: ${accountKey})`,
      ip,
      details: { retryAfterSeconds, account: accountKey },
    });
    return res.status(429).json({
      message: `Maximum login attempts exceeded. Access is locked for ${Math.ceil(retryAfterSeconds / 60)} minutes.`,
      retryAfterSeconds,
      locked: true,
      attemptsRemaining: 0,
    });
  }

  // Apply progressive delay if this IP had prior failed attempts
  if (ipStatus.delayMs > 0) {
    await sleep(ipStatus.delayMs);
  }

  const isConfigured = await passwordConfigured();
  if (!isConfigured) {
    recordEvent({
      type: "AUTH_CONFIG_ERROR",
      category: "auth",
      severity: "danger",
      message: "Admin password configuration missing in environment and database",
      ip,
    });
    return res.status(503).json({
      message: "Admin authentication service is temporarily misconfigured. Contact system administrator.",
    });
  }

  // Database-driven authentication: authenticates username & password against MongoDB AdminProfile
  const authResult = await authenticateAdminCredentials(rawUsername, password);

  if (!authResult.valid) {
    await dummyPasswordCheck(password);
    await recordFailedAttempt(ip, { ip, userAgent }, MAX_IP_ATTEMPTS);
    await recordFailedAttempt(`pair:${ip}:${accountKey}`, { ip, userAgent }, MAX_ATTEMPTS);

    const updatedIpStatus = getAttemptStatus(ip, MAX_IP_ATTEMPTS);
    const updatedPairStatus = getAttemptStatus(`pair:${ip}:${accountKey}`, MAX_ATTEMPTS);
    const remaining = Math.min(updatedIpStatus.attemptsRemaining, updatedPairStatus.attemptsRemaining);
    const locked = updatedIpStatus.locked || updatedPairStatus.locked;
    const retryAfter = Math.max(updatedIpStatus.retryAfterSeconds, updatedPairStatus.retryAfterSeconds);

    recordEvent({
      type: "AUTH_LOGIN_FAILED",
      category: "auth",
      severity: locked ? "danger" : "warning",
      message: `Failed admin authentication attempt (${remaining} of ${MAX_ATTEMPTS} attempts left before lockout)`,
      ip,
      details: {
        userAgent: userAgent.slice(0, 80),
        attemptsRemaining: remaining,
        locked,
      },
    });

    if (locked) {
      return res.status(429).json({
        message: `Maximum login attempts reached. Access locked for 15 minutes.`,
        attemptsRemaining: 0,
        locked: true,
        retryAfterSeconds: retryAfter,
      });
    }

    return res.status(401).json({
      message: "Invalid username or password. Please verify your credentials and try again.",
      attemptsRemaining: remaining,
      locked: false,
      retryAfterSeconds: 0,
    });
  }

  // Authentication succeeded. Clear this IP and this IP+username pair only.
  await clearFailedAttempts(ip);
  await clearFailedAttempts(`pair:${ip}:${accountKey}`);

  const profile = authResult.profile || (await getProfile());
  const sessionUser = profile.username || profile.ownerName || "owner";
  const session = signToken(sessionUser);

  // Set secure HttpOnly session cookie (generic name)
  res.cookie("sid", session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
    sameSite: "strict",
    maxAge: 30 * 60 * 1000,
    path: "/",
  });

  recordEvent({
    type: "AUTH_LOGIN_SUCCESS",
    category: "auth",
    severity: "success",
    message: `Owner desk session opened successfully from IP ${ip} for ${profile.ownerName}`,
    ip,
    details: {
      sessionId: session.sessionId,
      userAgent: userAgent.slice(0, 80),
    },
  });

  return res.json({
    expiresInMinutes: session.expiresInMinutes,
    expiresAt: session.expiresAt,
    expiresTimestamp: session.expiresTimestamp,
    role: "owner",
    username: profile.username,
    ownerName: profile.ownerName,
    designation: profile.designation,
    avatarUrl: profile.avatarUrl || "",
    email: profile.email,
  });
});

// Admin Logout - Server-side session revocation
router.post("/logout", async (req, res) => {
  const token = req.cookies?.sid || "";
  const ip = cleanIp(req);

  if (token) {
    await revokeToken(token, "admin_logout");
    recordEvent({
      type: "AUTH_LOGOUT",
      category: "auth",
      severity: "info",
      message: "Owner signed out and session revoked successfully",
      ip,
    });
  }

  res.clearCookie("sid", {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
    sameSite: "strict",
  });

  return res.json({ success: true, message: "Signed out successfully." });
});

// Admin Password Change - MongoDB & Session Revocation
router.post("/change-password", requireAdmin, async (req, res) => {
  const ip = cleanIp(req);
  const lockoutKey = `pwchange:${ip}`;

  const lockoutStatus = getAttemptStatus(lockoutKey);
  if (lockoutStatus.locked) {
    recordEvent({
      type: "SECURITY_BLOCKED",
      category: "auth",
      severity: "danger",
      message: `Blocked change-password attempt for locked IP (${ip})`,
      ip,
      details: { retryAfterSeconds: lockoutStatus.retryAfterSeconds },
    });
    return res.status(429).json({
      message: `Maximum attempts exceeded. Access temporarily locked for ${Math.ceil(
        lockoutStatus.retryAfterSeconds / 60
      )} minutes.`,
      retryAfterSeconds: lockoutStatus.retryAfterSeconds,
      locked: true,
      attemptsRemaining: 0,
    });
  }

  const { currentPassword, newPassword } = req.body || {};

  if (typeof currentPassword !== "string" || !currentPassword) {
    return res.status(400).json({ message: "Current password is required." });
  }

  if (typeof newPassword !== "string" || !newPassword) {
    return res.status(400).json({ message: "New password is required." });
  }

  if (req.body?.confirmPassword !== undefined && req.body.confirmPassword !== newPassword) {
    return res.status(400).json({ message: "New password and confirmation do not match." });
  }

  if (newPassword.length < 8 || newPassword.length > 72) {
    return res.status(400).json({
      message: "New password must be between 8 and 72 characters long.",
    });
  }

  if (newPassword === currentPassword) {
    return res.status(400).json({
      message: "New password must be different from your current password.",
    });
  }

  const isCurrentValid = await verifyAdminPassword(currentPassword);
  if (!isCurrentValid) {
    await recordFailedAttempt(lockoutKey, { ip });
    const updatedStatus = getAttemptStatus(lockoutKey);

    recordEvent({
      type: "AUTH_PASSWORD_CHANGE_FAILED",
      category: "auth",
      severity: updatedStatus.locked ? "danger" : "warning",
      message: `Failed admin password change attempt from IP ${ip} (${updatedStatus.attemptsRemaining} attempts left)`,
      ip,
      details: { attemptsRemaining: updatedStatus.attemptsRemaining, locked: updatedStatus.locked },
    });

    if (updatedStatus.locked) {
      return res.status(429).json({
        message: "Maximum password change attempts reached. Locked for 15 minutes.",
        locked: true,
        attemptsRemaining: 0,
        retryAfterSeconds: updatedStatus.retryAfterSeconds,
      });
    }

    return res.status(401).json({
      message: "Current password is incorrect. Please verify and try again.",
      code: "INVALID_CURRENT_PASSWORD",
      attemptsRemaining: updatedStatus.attemptsRemaining,
    });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: "Database is unavailable. Password cannot be updated at this time.",
    });
  }

  try {
    const hashed = await bcrypt.hash(newPassword, 10);
    await setPasswordHash(hashed);

    await clearFailedAttempts(lockoutKey);

    // Revoke current session token
    if (req.admin?.token) {
      await revokeToken(req.admin.token, "admin_password_changed");
    }

    // Clear session cookie
    res.clearCookie("sid", {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
      sameSite: "strict",
    });

    recordEvent({
      type: "AUTH_PASSWORD_CHANGED",
      category: "auth",
      severity: "success",
      message: `Admin password changed successfully from IP ${ip}`,
      ip,
    });

    return res.json({
      success: true,
      message: "Password changed successfully. Please sign in with your new password.",
    });
  } catch (err) {
    return res.status(500).json({
      message: "An unexpected error occurred while updating the password.",
    });
  }
});

// Update Owner Username (Requires current password verification)
router.post("/credentials/username", requireAdmin, async (req, res) => {
  const ip = cleanIp(req);
  const lockoutKey = `userchange:${ip}`;
  const lockoutStatus = getAttemptStatus(lockoutKey);
  if (lockoutStatus.locked) {
    return res.status(429).json({
      message: `Maximum attempts exceeded. Access temporarily locked for ${Math.ceil(
        lockoutStatus.retryAfterSeconds / 60
      )} minutes.`,
      retryAfterSeconds: lockoutStatus.retryAfterSeconds,
      locked: true,
      attemptsRemaining: 0,
    });
  }

  const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
  const newUsername = typeof req.body?.newUsername === "string" ? req.body.newUsername.trim() : "";

  if (!currentPassword) {
    return res.status(400).json({ message: "Current password is required to update username." });
  }

  if (!newUsername || newUsername.length < 3 || newUsername.length > 32) {
    return res.status(400).json({ message: "Username must be between 3 and 32 characters." });
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(newUsername)) {
    return res.status(400).json({ message: "Username may only contain letters, numbers, underscores, and hyphens." });
  }

  const isCurrentValid = await verifyAdminPassword(currentPassword);
  if (!isCurrentValid) {
    await recordFailedAttempt(lockoutKey, { ip });
    const updatedStatus = getAttemptStatus(lockoutKey);
    recordEvent({
      type: "AUTH_USERNAME_CHANGE_FAILED",
      category: "auth",
      severity: updatedStatus.locked ? "danger" : "warning",
      message: `Failed admin username change attempt from IP ${ip} (${updatedStatus.attemptsRemaining} attempts left)`,
      ip,
    });
    if (updatedStatus.locked) {
      return res.status(429).json({
        message: "Maximum attempts reached. Locked for 15 minutes.",
        locked: true,
        attemptsRemaining: 0,
        retryAfterSeconds: updatedStatus.retryAfterSeconds,
      });
    }
    return res.status(401).json({
      message: "Current password is incorrect. Please verify and try again.",
      code: "INVALID_CURRENT_PASSWORD",
      attemptsRemaining: updatedStatus.attemptsRemaining,
    });
  }

  await clearFailedAttempts(lockoutKey);

  try {
    const updatedUsername = await setAdminUsername(newUsername);
    const updatedProfile = await updateProfile({ username: updatedUsername });

    // Revoke previous session token before issuing updated session
    if (req.admin?.token) {
      await revokeToken(req.admin.token, "admin_username_changed");
    }

    // Issue updated session with new username
    const session = signToken(updatedUsername);
    res.cookie("sid", session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
      sameSite: "strict",
      maxAge: 30 * 60 * 1000,
      path: "/",
    });

    recordEvent({
      type: "AUTH_USERNAME_CHANGED",
      category: "auth",
      severity: "success",
      message: `Admin username updated successfully to '${updatedUsername}' from IP ${ip}`,
      ip,
    });

    return res.json({
      success: true,
      message: "Username updated successfully.",
      username: updatedUsername,
      profile: updatedProfile,
    });
  } catch (err) {
    return res.status(400).json({ message: err.message || "Could not update username." });
  }
});

// Verify token session validity and get fresh profile
router.get("/verify", requireAdmin, async (req, res) => {
  const profile = await getProfile();
  res.json({
    valid: true,
    role: req.admin?.role || "owner",
    username: profile.username,
    ownerName: profile.ownerName,
    designation: profile.designation,
    avatarUrl: profile.avatarUrl || "",
    email: profile.email,
    expiresAt: req.admin?.exp ? new Date(req.admin.exp).toISOString() : null,
    expiresTimestamp: req.admin?.exp || null,
    authTime: req.admin?.authTime || null,
    detectedIp: cleanIp(req),
    trustProxy: req.app.get("trust proxy"),
    timestamp: new Date().toISOString(),
  });
});

// Explicit sliding session renewal ("Stay signed in" action)
router.post("/session/renew", requireAdmin, async (req, res) => {
  const now = Date.now();
  const authTime = req.admin?.authTime || now;
  const session = signToken(req.admin?.sub || "owner", authTime);
  if (session.expiresTimestamp <= now) {
    return res.status(401).json({
      message: "Maximum 8-hour session lifetime reached. Please sign in again.",
      code: "AUTH_EXPIRED",
      expired: true,
    });
  }

  res.cookie("sid", session.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || req.secure || req.headers["x-forwarded-proto"] === "https",
    sameSite: "strict",
    maxAge: Math.max(1000, session.expiresTimestamp - now),
    path: "/",
  });
  res.setHeader("X-Session-Expires", String(session.expiresTimestamp));

  return res.json({
    success: true,
    expiresInMinutes: session.expiresInMinutes,
    expiresAt: session.expiresAt,
    expiresTimestamp: session.expiresTimestamp,
    authTime: session.authTime,
  });
});

// Owner Profile Retrieval
router.get("/profile", requireAdmin, async (req, res) => {
  try {
    const profile = await getProfile();
    res.json(profile);
  } catch (err) {
    res.status(500).json({ message: "Could not retrieve owner profile." });
  }
});

// Owner Profile & Avatar Update
router.put("/profile", requireAdmin, async (req, res) => {
  try {
    const updated = await updateProfile(req.body);
    recordEvent({
      type: "ADMIN_PROFILE_UPDATED",
      category: "admin",
      severity: "info",
      message: "Owner profile details / photo updated successfully",
      ip: cleanIp(req),
    });
    res.json({
      success: true,
      message: "Profile updated successfully.",
      profile: updated,
    });
  } catch (err) {
    res.status(400).json({ message: err.message || "Could not update owner profile." });
  }
});

// Dashboard Overview Data
router.get("/overview", requireAdmin, async (req, res) => {
  try {
    const data = await overview();
    res.json(data);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Could not load service desk overview." });
  }
});

// Unified Search across Products, Items, Customers, Orders, Reports
router.get("/search", requireAdmin, async (req, res) => {
  try {
    const q = queryString(req.query, "q", 100);
    const results = await searchAll(q);
    res.json(results);
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Search query failed." });
  }
});

// Audit & Security Logs
router.get("/logs", requireAdmin, async (req, res) => {
  const limit = queryInt(req.query, "limit", { min: 1, max: 200, fallback: 50 });
  const category = queryEnum(req.query, "category", LOG_CATEGORIES, "all");

  try {
    const logs = await getRecentLogs(limit, category);
    const stats = await getSecurityStats();
    res.json({
      logs,
      stats,
      detectedIp: cleanIp(req),
      trustProxy: req.app.get("trust proxy"),
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(500).json({ message: "Could not load audit logs." });
  }
});

// Admin Lockout Emergency Recovery Endpoint (requires dedicated ADMIN_RECOVERY_KEY >= 32 chars)
router.post("/unlock", async (req, res) => {
  const ip = cleanIp(req);
  const unlockLockoutKey = `unlock:${ip}`;

  const unlockStatus = getAttemptStatus(unlockLockoutKey);
  if (unlockStatus.locked) {
    return res.status(429).json({
      message: `Too many failed recovery attempts. Locked for ${Math.ceil(unlockStatus.retryAfterSeconds / 60)} minutes.`,
      retryAfterSeconds: unlockStatus.retryAfterSeconds,
      locked: true,
    });
  }

  const expectedKey = typeof process.env.ADMIN_RECOVERY_KEY === "string" ? process.env.ADMIN_RECOVERY_KEY.trim() : "";
  if (!expectedKey || expectedKey.length < 32) {
    return res.status(503).json({
      message: "Emergency unlock is disabled because ADMIN_RECOVERY_KEY (min 32 chars) is not configured.",
    });
  }

  const recoveryKey = typeof req.body?.recoveryKey === "string" ? req.body.recoveryKey.trim() : "";
  const rawTargetIp = typeof req.body?.ip === "string" ? req.body.ip.trim() : "";
  const targetIp = rawTargetIp && /^[0-9a-fA-F:.]{3,45}$/.test(rawTargetIp) ? rawTargetIp : ip;
  const targetUsername = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";

  const givenBuf = Buffer.from(recoveryKey, "utf8");
  const expectedBuf = Buffer.from(expectedKey, "utf8");
  const isMatch = givenBuf.length === expectedBuf.length && crypto.timingSafeEqual(givenBuf, expectedBuf);

  if (!recoveryKey || !isMatch) {
    await recordFailedAttempt(unlockLockoutKey, { ip });
    recordEvent({
      type: "SECURITY_UNLOCK_FAILED",
      category: "security",
      severity: "danger",
      message: `Failed admin lockout recovery attempt from IP ${ip}`,
      ip,
    });
    return res.status(403).json({ message: "Invalid or missing recovery key." });
  }

  await clearFailedAttempts(unlockLockoutKey);
  await clearFailedAttempts(targetIp);
  if (targetUsername) {
    await clearFailedAttempts(`pair:${targetIp}:${targetUsername}`);
  }

  recordEvent({
    type: "SECURITY_UNLOCK_SUCCESS",
    category: "security",
    severity: "warning",
    message: `Lockout cleared via recovery key for IP ${targetIp} by ${ip}`,
    ip,
    details: { targetIp, targetUsername: targetUsername || null },
  });

  return res.json({ success: true, message: "Lockout cleared successfully." });
});

module.exports = router;
