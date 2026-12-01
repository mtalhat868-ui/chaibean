const mongoose = require("mongoose");

const adminProfileSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, default: "admin" },
    ownerName: { type: String, trim: true, default: "Cafe Owner" },
    designation: { type: String, trim: true, default: "Owner & Master Roaster" },
    email: { type: String, trim: true, default: "owner@chaibean.com" },
    avatarUrl: { type: String, default: "" },
    passwordHash: { type: String, select: false, default: "" },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdminProfile", adminProfileSchema);
