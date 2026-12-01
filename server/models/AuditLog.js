const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    type: { type: String, required: true, index: true },
    category: { type: String, default: "system", index: true },
    severity: { type: String, default: "info", index: true },
    message: { type: String, required: true },
    ip: { type: String, default: "unknown" },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now, index: true },
  },
  {
    timestamps: true,
  }
);

// TTL index to automatically prune events after 90 days
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
