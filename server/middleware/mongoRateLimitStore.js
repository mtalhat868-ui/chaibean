const mongoose = require("mongoose");
const RateLimitHit = require("../models/RateLimitHit");

/**
 * express-rate-limit store backed by MongoDB so counters survive restarts.
 * If MongoDB is disconnected, the same process keeps an in-memory fallback.
 * That fallback is lost on restart; lockouts use LockoutState the same way.
 */
class MongoRateLimitStore {
  constructor(prefix, windowMs = 15 * 60 * 1000) {
    this.prefix = prefix;
    this.windowMs = windowMs;
    this.memory = new Map();
  }

  init(options) {
    if (options && Number.isFinite(options.windowMs)) {
      this.windowMs = options.windowMs;
    }
  }

  storageKey(key) {
    return `${this.prefix}:${key}`;
  }

  memoryIncrement(id, now) {
    let current = this.memory.get(id);
    if (!current || current.resetTime.getTime() <= now) {
      current = { hits: 1, resetTime: new Date(now + this.windowMs) };
    } else {
      current = { hits: current.hits + 1, resetTime: current.resetTime };
    }
    this.memory.set(id, current);
    return { totalHits: current.hits, resetTime: current.resetTime };
  }

  async increment(key) {
    const id = this.storageKey(key);
    const now = Date.now();

    if (!mongoose.connection || mongoose.connection.readyState !== 1) {
      return this.memoryIncrement(id, now);
    }

    try {
      const existing = await RateLimitHit.findOne({ key: id }).lean();
      if (!existing || new Date(existing.resetTime).getTime() <= now) {
        const resetTime = new Date(now + this.windowMs);
        const doc = await RateLimitHit.findOneAndUpdate(
          { key: id },
          { $set: { hits: 1, resetTime } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();
        return { totalHits: doc.hits, resetTime: doc.resetTime };
      }

      const doc = await RateLimitHit.findOneAndUpdate(
        { key: id },
        { $inc: { hits: 1 } },
        { new: true }
      ).lean();
      return { totalHits: doc.hits, resetTime: doc.resetTime };
    } catch {
      return this.memoryIncrement(id, now);
    }
  }

  async decrement(key) {
    const id = this.storageKey(key);
    const current = this.memory.get(id);
    if (current && current.hits > 0) {
      current.hits -= 1;
      this.memory.set(id, current);
    }
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      await RateLimitHit.updateOne({ key: id, hits: { $gt: 0 } }, { $inc: { hits: -1 } }).catch(() => {});
    }
  }

  async resetKey(key) {
    const id = this.storageKey(key);
    this.memory.delete(id);
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      await RateLimitHit.deleteOne({ key: id }).catch(() => {});
    }
  }
}

module.exports = { MongoRateLimitStore };
