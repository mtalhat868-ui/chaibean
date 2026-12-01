const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: {
      type: String,
      required: true,
      enum: ["Coffee", "Chai", "Cold Drinks", "Snacks"],
      index: true,
    },
    price: { type: Number, required: true, min: 0, max: 1000000 },
    description: { type: String, default: "", maxlength: 500 },
    image: { type: String, default: "", maxlength: 600 },
    isAvailable: { type: Boolean, default: true, index: true },
    discountPercentage: { type: Number, default: 0, min: 0, max: 90 },
    discountedPrice: { type: Number, default: null },
    discountExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

menuItemSchema.index({ category: 1, isAvailable: 1 });

module.exports = mongoose.model("MenuItem", menuItemSchema);
