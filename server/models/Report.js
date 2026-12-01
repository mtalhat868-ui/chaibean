const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    reportNumber: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    customerEmail: { type: String, default: "", trim: true, maxlength: 120 },
    customerPhone: { type: String, default: "", trim: true, maxlength: 30 },
    category: {
      type: String,
      enum: ["Service Quality", "Food & Drink", "Table Reservation", "Billing", "Ambience", "General Feedback"],
      default: "General Feedback",
      index: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    relatedOrderId: { type: String, default: "", maxlength: 60 },
    status: {
      type: String,
      enum: ["pending", "in-review", "resolved"],
      default: "pending",
      index: true,
    },
    adminNotes: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Report", reportSchema);
