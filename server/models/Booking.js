const mongoose = require("mongoose");
const crypto = require("crypto");

function generateBookingRef() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `BK-${year}-${suffix}`;
}

const bookingSchema = new mongoose.Schema(
  {
    bookingRef: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, default: "", trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    date: { type: String, required: true, index: true },
    time: { type: String, required: true },
    dateTimeUtc: { type: Date, index: true },
    guests: { type: Number, required: true, min: 1, max: 20 },
    note: { type: String, default: "", maxlength: 400 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "cancelled"],
      default: "pending",
      index: true,
    },
    adminMessage: { type: String, default: "", maxlength: 500 },
    adminMessageAt: { type: Date, default: null },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String, default: "System" },
        changedAt: { type: Date, default: Date.now },
        message: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

bookingSchema.index({ date: 1, time: 1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ email: 1, bookingRef: 1 });
bookingSchema.index({ phone: 1, bookingRef: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
module.exports.generateBookingRef = generateBookingRef;
