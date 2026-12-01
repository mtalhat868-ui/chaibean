const mongoose = require("mongoose");

const revokedTokenSchema = new mongoose.Schema(
  {
    tokenSignature: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    reason: {
      type: String,
      default: "logout",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RevokedToken", revokedTokenSchema);
