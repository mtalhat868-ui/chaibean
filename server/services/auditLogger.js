/**
 * ChaiBean Admin Audit & Security Event Logger
 * Records administrative and authentication events safely with append-only MongoDB persistence
 * and in-memory fallback ring buffer.
 */

const mongoose = require("mongoose");
const AuditLog = require("../models/AuditLog");

const MAX_LOGS = 300;
const memoryLogs = [];

function cleanIp(ip) {
  if (!ip) return "unknown";
  return String(ip).replace(/^::ffff:/, "").trim();
}

/**
 * Record an administrative or security event.
 */
async function recordEvent({ type, category = "system", severity = "info", message, ip, details = {} }) {
  // Defensive scrub: ensure no passwords, tokens, or authorization headers are recorded
  const safeDetails = { ...details };
  delete safeDetails.password;
  delete safeDetails.token;
  delete safeDetails.secret;
  delete safeDetails.authorization;
  delete safeDetails.cookie;

  const entry = {
    type: String(type || "EVENT"),
    category: String(category),
    severity: String(severity),
    message: String(message || type),
    ip: cleanIp(ip),
    details: safeDetails,
    timestamp: new Date().toISOString(),
  };

  memoryLogs.unshift({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...entry,
  });

  if (memoryLogs.length > MAX_LOGS) {
    memoryLogs.pop();
  }

  // Persist to MongoDB when connected
  if (mongoose.connection.readyState === 1) {
    try {
      await AuditLog.create({
        type: entry.type,
        category: entry.category,
        severity: entry.severity,
        message: entry.message,
        ip: entry.ip,
        details: entry.details,
        timestamp: new Date(entry.timestamp),
      });
    } catch (err) {
      // In-memory fallback
    }
  }

  // Also log to server console for terminal monitoring
  const tag = `[AUDIT - ${entry.severity.toUpperCase()}]`;
  console.log(`${new Date().toLocaleTimeString()} ${tag} [${entry.category}] ${entry.message} (IP: ${entry.ip})`);

  return entry;
}

/**
 * Retrieve recent audit logs from MongoDB if available, otherwise from memory.
 */
async function getRecentLogs(limit = 100, category = null) {
  const safeLimit = Math.min(Math.max(1, parseInt(limit, 10) || 50), 200);

  if (mongoose.connection.readyState === 1) {
    try {
      const query = {};
      if (category && category !== "all") {
        query.category = category;
      }
      const docs = await AuditLog.find(query)
        .sort({ timestamp: -1 })
        .limit(safeLimit)
        .lean();

      return docs.map((d) => ({
        id: d._id.toString(),
        type: d.type,
        category: d.category,
        severity: d.severity,
        message: d.message,
        ip: d.ip,
        details: d.details || {},
        timestamp: d.timestamp ? new Date(d.timestamp).toISOString() : new Date().toISOString(),
      }));
    } catch {
      // Fallback to memory
    }
  }

  let list = memoryLogs;
  if (category && category !== "all") {
    list = list.filter((item) => item.category === category);
  }
  return list.slice(0, safeLimit);
}

/**
 * Compute security statistics for the last 24 hours.
 */
async function getSecurityStats() {
  const now = Date.now();
  const past24h = new Date(now - 24 * 60 * 60 * 1000);

  if (mongoose.connection.readyState === 1) {
    try {
      const [agg] = await AuditLog.aggregate([
        { $match: { timestamp: { $gte: past24h } } },
        {
          $group: {
            _id: null,
            totalEventsPast24h: { $sum: 1 },
            successfulLogins: {
              $sum: { $cond: [{ $eq: ["$type", "AUTH_LOGIN_SUCCESS"] }, 1, 0] },
            },
            failedLogins: {
              $sum: { $cond: [{ $eq: ["$type", "AUTH_LOGIN_FAILED"] }, 1, 0] },
            },
            menuChanges: {
              $sum: { $cond: [{ $eq: ["$category", "menu"] }, 1, 0] },
            },
            bookingUpdates: {
              $sum: { $cond: [{ $eq: ["$category", "booking"] }, 1, 0] },
            },
          },
        },
      ]);
      return {
        totalEventsPast24h: agg?.totalEventsPast24h || 0,
        successfulLogins: agg?.successfulLogins || 0,
        failedLogins: agg?.failedLogins || 0,
        menuChanges: agg?.menuChanges || 0,
        bookingUpdates: agg?.bookingUpdates || 0,
      };
    } catch {
      // Fallback to memory
    }
  }

  const recent = memoryLogs.filter((l) => new Date(l.timestamp).getTime() >= past24h.getTime());
  return {
    totalEventsPast24h: recent.length,
    successfulLogins: recent.filter((l) => l.type === "AUTH_LOGIN_SUCCESS").length,
    failedLogins: recent.filter((l) => l.type === "AUTH_LOGIN_FAILED").length,
    menuChanges: recent.filter((l) => l.category === "menu").length,
    bookingUpdates: recent.filter((l) => l.category === "booking").length,
  };
}

module.exports = {
  recordEvent,
  getRecentLogs,
  getSecurityStats,
};
