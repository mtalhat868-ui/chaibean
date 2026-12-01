const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    menuItemId: { type: String, required: true },
    name: { type: String, required: true, maxlength: 100 },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 100 },
    category: { type: String, default: "Coffee", maxlength: 50 },
  },
  { _id: false }
);

const customerMessageSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, maxlength: 500 },
    sentAt: { type: Date, default: Date.now },
    sender: { type: String, default: "ChaiBean Desk", maxlength: 80 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    orderType: {
      type: String,
      enum: ["dine-in", "takeaway"],
      default: "dine-in",
      index: true,
    },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    customerEmail: { type: String, default: "", trim: true, maxlength: 120 },
    customerPhone: { type: String, required: true, trim: true, maxlength: 30 },
    tableNumber: { type: String, default: "Counter / Takeaway", maxlength: 50 },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "ready", "completed", "rejected", "cancelled", "returned"],
      default: "pending",
      index: true,
    },
    returnReason: { type: String, default: "", maxlength: 400 },
    returnStatus: {
      type: String,
      enum: ["none", "requested", "approved", "rejected", "refunded"],
      default: "none",
      index: true,
    },
    notes: { type: String, default: "", maxlength: 400 },
    // Takeaway-specific fields
    pickupDate: { type: String, default: "", maxlength: 10 },
    pickupTime: { type: String, default: "", maxlength: 5 },
    adminMessage: { type: String, default: "", maxlength: 500 },
    adminMessageAt: { type: Date, default: null },
    messagesSent: [customerMessageSchema],
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ orderType: 1, status: 1 });
orderSchema.index({ returnStatus: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ customerPhone: 1, createdAt: -1 });
orderSchema.index({ customerEmail: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
