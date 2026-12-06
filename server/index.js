const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const https = require("https");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

// Load .env reliably from server directory, then fallback to current working directory
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
if (!process.env.MONGO_URI) {
  require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });
}

// Require SESSION_SECRET at boot
const { getSessionSecret } = require("./middleware/requireAdmin");
try {
  getSessionSecret();
} catch (err) {
  console.error(err.message);
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  }
}

const { isCloudinaryConfigured } = require("./services/uploadService");

// Production guard rails: refuse to boot with unsafe config in production
if (process.env.NODE_ENV === "production") {
  const prodErrors = [];
  if (!process.env.MONGO_URI) {
    prodErrors.push("MONGO_URI environment variable is required in production.");
  }
  if (process.env.ADMIN_PASSWORD_HASH && (!process.env.ADMIN_PASSWORD_HASH.startsWith("$2") || process.env.ADMIN_PASSWORD_HASH.length < 20)) {
    prodErrors.push("ADMIN_PASSWORD_HASH (if specified in environment) must be a valid bcrypt hash starting with $2.");
  }
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    prodErrors.push("SESSION_SECRET must be at least 32 characters in production.");
  }
  if (process.env.DEMO_MODE === "true") {
    prodErrors.push("DEMO_MODE must be disabled in production.");
  }

  // C4: Require explicit ALLOWED_ORIGINS (valid https origins) and TRUST_PROXY in production
  const rawProdOrigins = (process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
  if (rawProdOrigins.length === 0) {
    prodErrors.push("ALLOWED_ORIGINS environment variable is required in production (comma-separated https origins).");
  } else {
    for (const origin of rawProdOrigins) {
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== "https:" || parsed.origin !== origin) {
          prodErrors.push(`Invalid ALLOWED_ORIGINS entry "${origin}": must be a valid https:// origin without trailing slash or path.`);
        }
      } catch {
        prodErrors.push(`Invalid ALLOWED_ORIGINS entry "${origin}": must be a valid https:// URL.`);
      }
    }
  }

  const rawProdTrustProxy = (process.env.TRUST_PROXY ?? "").trim().toLowerCase();
  if (!rawProdTrustProxy || (rawProdTrustProxy !== "false" && !/^[0-5]$/.test(rawProdTrustProxy))) {
    prodErrors.push("TRUST_PROXY must be explicitly set in production (e.g. 2 for Vercel -> Railway, or 0-5 / false).");
  }

  // C6: Require Cloudinary in production unless ALLOW_LOCAL_UPLOADS=true
  if (process.env.ALLOW_LOCAL_UPLOADS !== "true" && !isCloudinaryConfigured()) {
    prodErrors.push("CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are required in production.");
  }

  if (prodErrors.length > 0) {
    console.error("FATAL PRODUCTION CONFIGURATION ERROR:");
    prodErrors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
}

const app = express();
app.disable("x-powered-by");

// Trust reverse proxy for accurate client IP identification without blindly trusting all hops.
// Only non-negative integer hop counts (0-5) are permitted; defaults to 2 (Vercel edge rewrite -> Railway proxy).
// To verify the hop count in a new environment, temporarily log req.ip (and req.ips) on a test request
// and adjust TRUST_PROXY until req.ip matches your real client IP.
const rawTrustProxy = (process.env.TRUST_PROXY ?? "2").trim().toLowerCase();
let trustProxySetting = 2;
if (rawTrustProxy === "false" || rawTrustProxy === "0") {
  trustProxySetting = false;
} else if (/^[1-5]$/.test(rawTrustProxy)) {
  trustProxySetting = Number(rawTrustProxy);
} else if (rawTrustProxy !== "2") {
  console.warn(`Invalid TRUST_PROXY="${process.env.TRUST_PROXY}"; defaulting safely to 2 hops.`);
}
app.set("trust proxy", trustProxySetting);

// Enforce HTTPS in production behind reverse proxy (exempt health checks)
if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    if (req.path === "/health" || req.path === "/api/health") {
      return next();
    }
    if (!req.secure && req.headers["x-forwarded-proto"] !== "https") {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
    next();
  });
}

// Security HTTP headers with strict Content-Security-Policy (CSP) & HSTS
const isProd = process.env.NODE_ENV === "production";
app.use(
  helmet({
    hsts: isProd
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true,
        }
      : false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com", "https://res.cloudinary.com"],
        mediaSrc: ["'self'", "blob:", "https://images.unsplash.com"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        ...(isProd ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// High-performance response compression (gzip / deflate)
app.use(compression());

// Parse cookies securely
app.use(cookieParser());

// Static file serving for user uploads (avatar photos)
app.use(
  "/uploads",
  express.static(path.resolve(__dirname, "uploads"), {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

// Allowed origins CORS configuration (Fixes B6)
const rawAllowed = process.env.ALLOWED_ORIGINS || "https://localhost:5173,https://localhost:5000,http://localhost:5173,http://localhost:5000,http://localhost:3000";
const allowedOrigins = rawAllowed.split(",").map((o) => o.trim()).filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. mobile apps, curl, same-origin)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error(`CORS origin '${origin}' is not permitted.`);
      corsErr.status = 403;
      return callback(corsErr);
    },
    credentials: true,
  })
);

// Tiered rate limiters (Fixes B6)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts from this IP. Please try again after 15 minutes." },
});

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many submissions from this IP. Please try again shortly." },
});

const publicReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const unlockLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many unlock attempts from this IP. Please try again after 15 minutes." },
});

// Tiered body parsers: standard 250kb for general API, 5mb for avatar and menu product uploads
app.use(["/api/admin/profile", "/api/admin/menu"], express.json({ limit: "5mb" }));
app.use(express.json({ limit: "250kb" }));

// Prevent NoSQL injection across request body parameters (Requirement 6)
function sanitizeBody(target) {
  if (target && typeof target === "object") {
    for (const key of Object.keys(target)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete target[key];
      } else if (typeof target[key] === "object" && target[key] !== null) {
        sanitizeBody(target[key]);
      }
    }
  }
}

app.use((req, res, next) => {
  sanitizeBody(req.body);
  next();
});

const { requireAdmin, loadLockoutsFromDb } = require("./middleware/requireAdmin");
const { parseReport } = require("./utils/sanitize");
const menuRoutes = require("./routes/menuRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const orderRoutes = require("./routes/orderRoutes");
const { createReport, createPublicOrder } = require("./services/cafeData");
const { CAFE_HOURS, getMaxAdvanceDays, generateTimeSlots } = require("./data/cafeHours");

// Public API endpoints
app.get("/api/config", publicReadLimiter, (req, res) => {
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
  res.json({
    hours: CAFE_HOURS,
    slots: generateTimeSlots(CAFE_HOURS.weekday.open, CAFE_HOURS.weekday.lastBooking),
    maxAdvanceDays: getMaxAdvanceDays(),
    timezone: process.env.CAFE_TIMEZONE || "Asia/Karachi",
  });
});
app.use("/api/menu", publicReadLimiter, menuRoutes);
app.use("/api/bookings", submissionLimiter, bookingRoutes);
app.use("/api/orders", publicReadLimiter, orderRoutes);

// Public Order Creation (Online Ordering)
app.post("/api/orders", submissionLimiter, async (req, res) => {
  try {
    const order = await createPublicOrder(req.body);
    res.status(201).json({
      success: true,
      message: "Order placed successfully! We are preparing your order.",
      order,
    });
  } catch (err) {
    const status = err.status || 400;
    res.status(status).json({ message: err.message || "Could not place order." });
  }
});

// Public Customer Feedback & Report Submission
app.post("/api/reports", submissionLimiter, async (req, res) => {
  const parsed = parseReport(req.body);
  if (parsed.isSpam) {
    return res.status(201).json({
      success: true,
      message: "Thank you for sharing your experience. Our management team will review your report shortly.",
      report: {
        reportId: "REP-" + Date.now().toString(36).toUpperCase(),
        status: "received",
      },
    });
  }
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const report = await createReport(parsed.value);
    res.status(201).json({
      success: true,
      message: "Thank you for sharing your experience. Our management team will review your report shortly.",
      report,
    });
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not submit report." });
  }
});

// Prevent browser and intermediary caching for administrative and telemetry endpoints
app.use(["/api/admin", "/api/health"], (req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

// Protected Admin API routes
app.use("/api/admin/menu", requireAdmin, require("./routes/adminMenu"));
app.use("/api/admin/bookings", requireAdmin, require("./routes/adminBookings"));
app.use("/api/admin/orders", requireAdmin, require("./routes/adminOrders"));
app.use("/api/admin/sales", requireAdmin, require("./routes/adminSales"));
app.use("/api/admin/customers", requireAdmin, require("./routes/adminCustomers"));
app.use("/api/admin/reports", requireAdmin, require("./routes/adminReports"));
app.use("/api/admin/returns", requireAdmin, require("./routes/adminReturns"));
app.use("/api/admin/discounts", requireAdmin, require("./routes/adminDiscounts"));
app.use("/api/admin/uploads", requireAdmin, require("./routes/adminUploads"));
app.use("/api/admin/notifications", requireAdmin, require("./routes/adminNotifications"));
app.use("/api/admin/login", loginLimiter);
app.use("/api/admin/unlock", unlockLimiter);
app.use("/api/admin", require("./routes/adminAuth"));

// Root status & Health check
app.get("/", (req, res) => {
  res.json({
    name: "ChaiBean Artisan API",
    status: "running",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    demoMode: process.env.DEMO_MODE === "true",
    timestamp: new Date().toISOString(),
  });
});

app.get(["/health", "/api/health"], (req, res) => {
  res.json({
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    demoMode: process.env.DEMO_MODE === "true",
    timestamp: new Date().toISOString(),
  });
});

// Centralized error handling - never leak internal stack traces to clients
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) {
    console.error("Unhandled API Error:", err.message);
  }
  res.status(status).json({
    message: status === 403 ? (err.message || "Forbidden: Origin not permitted.") : (status >= 500 ? "An unexpected server error occurred." : err.message),
    timestamp: new Date().toISOString(),
  });
});

const PORT = process.env.PORT || 5000;
const sslKeyPath = process.env.SSL_KEY_PATH || path.resolve(__dirname, "../certs/localhost-key.pem");
const sslCertPath = process.env.SSL_CERT_PATH || path.resolve(__dirname, "../certs/localhost-cert.pem");
const hasLocalSsl =
  process.env.NODE_ENV !== "production" &&
  process.env.NODE_ENV !== "test" &&
  process.env.USE_HTTPS !== "false" &&
  fs.existsSync(sslKeyPath) &&
  fs.existsSync(sslCertPath);

// Start Express server (HTTPS when local SSL certs are present, HTTP behind reverse proxy in production)
const server = hasLocalSsl
  ? https
      .createServer(
        {
          key: fs.readFileSync(sslKeyPath),
          cert: fs.readFileSync(sslCertPath),
        },
        app
      )
      .listen(PORT, () => {
        console.log(`ChaiBean HTTPS Server running on https://localhost:${PORT}`);
      })
  : app.listen(PORT, () => {
      console.log(`ChaiBean Server running on port ${PORT}`);
      if (process.env.NODE_ENV !== "test") {
        console.log(`CORS allowed origins: ${allowedOrigins.join(", ")} | trust proxy: ${trustProxySetting}`);
      }
    });

// Connect to MongoDB with robust connection management and pooling
function connectMongoDB() {
  if (!process.env.MONGO_URI) {
    console.warn("WARNING: MONGO_URI is not defined in server/.env.");
    return;
  }

  mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
      minPoolSize: 2,
    })
    .then(() => {
      console.log("MongoDB connected successfully to ChaiBean cluster.");
      loadLockoutsFromDb().catch(() => {});
    })
    .catch((err) => {
      console.warn("MongoDB initial connection notice:", err.message);
      console.warn("Notice: Operational and administrative endpoints require an active MongoDB connection.");
    });
}

if (process.env.NODE_ENV !== "test") {
  connectMongoDB();
}

// Graceful shutdown handling
function gracefulShutdown(signal) {
  console.log(`Received ${signal}. Initiating graceful shutdown of ChaiBean server...`);
  server.close(async () => {
    console.log("HTTP server closed.");
    try {
      await mongoose.connection.close(false);
      console.log("MongoDB connection closed.");
    } catch (err) {
      console.warn("Error during MongoDB disconnection:", err.message);
    }
    process.exit(0);
  });

  // Force exit after 10 seconds if hanging
  setTimeout(() => {
    console.error("Forceful shutdown after timeout.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
});

module.exports = { app, server };
