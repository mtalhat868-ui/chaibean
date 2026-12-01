const mongoose = require("mongoose");

const discountSchema = new mongoose.Schema(
  {
    menuItemId: { type: String, required: true, index: true },
    productName: { type: String, required: true, maxlength: 100 },
    discountPercentage: { type: Number, required: true, min: 1, max: 90 },
    originalPrice: { type: Number, required: true, min: 0 },
    discountedPrice: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    createdBy: { type: String, default: "Owner", maxlength: 80 },
    status: {
      type: String,
      enum: ["active", "expired", "revoked"],
      default: "active",
      index: true,
    },
    note: { type: String, default: "", maxlength: 300 },
    image: { type: String, default: "", maxlength: 600 },
  },
  { timestamps: true }
);

discountSchema.index({ status: 1, endDate: 1 });
discountSchema.index({ menuItemId: 1, status: 1 });

module.exports = mongoose.model("Discount", discountSchema);
