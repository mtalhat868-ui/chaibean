const mongoose = require("mongoose");

const rateLimitHitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  hits: { type: Number, required: true, min: 0 },
  resetTime: { type: Date, required: true },
});

rateLimitHitSchema.index({ resetTime: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("RateLimitHit", rateLimitHitSchema);
