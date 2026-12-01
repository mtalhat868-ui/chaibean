const mongoose = require("mongoose");
const Discount = require("../models/Discount");
const MenuItem = require("../models/MenuItem");
const { parseDiscount } = require("../utils/sanitize");

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function checkDatabase() {
  if (mongoose.connection.readyState !== 1) {
    throw fail(503, "Database connection unavailable. Active MongoDB connection required.");
  }
}

/**
 * Computes effective active discounts dynamically:
 * status === "active" AND startDate <= now < endDate.
 * Prevents premature (future-dated) or expired discounts from ever applying.
 */
async function getEffectiveDiscountsMap() {
  const now = new Date();
  const map = new Map();

  if (mongoose.connection.readyState === 1) {
    try {
      const activeDiscounts = await Discount.find({
        status: "active",
        startDate: { $lte: now },
        endDate: { $gt: now },
      }).lean();

      for (const d of activeDiscounts) {
        map.set(String(d.menuItemId), d);
      }
    } catch {
      // In case of query error, return empty map
    }
  }

  return map;
}

async function listDiscounts() {
  checkDatabase();
  const discounts = await Discount.find().sort({ createdAt: -1 }).lean();
  return discounts;
}

async function createDiscount(data, onInvalidateCache = null) {
  checkDatabase();

  const validated = parseDiscount(data);
  if (validated.error) {
    throw fail(400, validated.error);
  }

  const { menuItemId, discountPercentage, startDate, endDate, note, image } = validated.value;

  const product = await MenuItem.findById(menuItemId).lean();
  if (!product) {
    throw fail(404, "Menu product not found for this discount promotion.");
  }

  const originalPrice = product.price;
  const discountedPrice = Math.round(originalPrice * (1 - discountPercentage / 100));
  const now = new Date();
  const startDt = new Date(startDate);
  const endDt = new Date(endDate);

  const entry = {
    menuItemId: String(product._id),
    productName: product.name,
    discountPercentage,
    originalPrice,
    discountedPrice,
    startDate: startDt,
    endDate: endDt,
    createdBy: data.createdBy || "Owner",
    status: "active",
    note: note || "",
    image: image || product.image || "",
  };

  const saved = await Discount.create(entry);

  // Requirement 5: Stop writing discount fields into MenuItem at creation time for future discounts.
  // Only sync to MenuItem if the discount is CURRENTLY active (startDate <= now < endDate).
  if (startDt <= now && now < endDt) {
    await MenuItem.findByIdAndUpdate(product._id, {
      discountPercentage,
      discountedPrice,
      discountExpiresAt: endDt,
    });
  }

  if (typeof onInvalidateCache === "function") {
    onInvalidateCache();
  }

  return saved.toObject();
}

async function revokeDiscount(id, onInvalidateCache = null) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid discount ID format.");
  }

  const discount = await Discount.findById(id);
  if (!discount) {
    throw fail(404, "Discount promotion not found.");
  }

  discount.status = "revoked";
  await discount.save();

  // Reset MenuItem discount fields
  await MenuItem.findByIdAndUpdate(discount.menuItemId, {
    discountPercentage: 0,
    discountedPrice: null,
    discountExpiresAt: null,
  });

  if (typeof onInvalidateCache === "function") {
    onInvalidateCache();
  }

  return discount.toObject();
}

module.exports = {
  getEffectiveDiscountsMap,
  listDiscounts,
  createDiscount,
  revokeDiscount,
};
