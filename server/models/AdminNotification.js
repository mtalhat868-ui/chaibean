const mongoose = require("mongoose");

const adminNotificationSchema = new mongoose.Schema(
  {
    eventKey: { type: String, required: true, unique: true, index: true },
    kind: {
      type: String,
      enum: ["takeaway_order", "dinein_order", "table_booking"],
      required: true,
      index: true,
    },
    title: { type: String, required: true, maxlength: 140 },
    customerName: { type: String, required: true, maxlength: 120 },
    reference: { type: String, required: true, maxlength: 60 },
    targetId: { type: String, default: "", maxlength: 60 },
    summary: { type: String, default: "", maxlength: 240 },
    read: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

adminNotificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AdminNotification", adminNotificationSchema);
