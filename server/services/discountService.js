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

function computeDiscountStatus(discount, now = new Date()) {
  if (!discount) return "expired";
  if (discount.status === "revoked") return "revoked";
  const start = new Date(discount.startDate);
  const end = new Date(discount.endDate);
  if (now < start) return "scheduled";
  if (now >= end) return "expired";
  return "active";
}

async function listDiscounts() {
  checkDatabase();
  const now = new Date();
  const discounts = await Discount.find().sort({ createdAt: -1 }).lean();
  return discounts.map((d) => ({
    ...d,
    status: computeDiscountStatus(d, now),
  }));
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

  // Reject overlapping active or scheduled discounts for the same item
  const overlapping = await Discount.findOne({
    menuItemId: String(product._id),
    status: { $ne: "revoked" },
    startDate: { $lt: endDt },
    endDate: { $gt: startDt },
  }).lean();
  if (overlapping) {
    throw fail(409, `An active or scheduled discount already overlaps this period for "${product.name}".`);
  }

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

  const result = saved.toObject();
  result.status = computeDiscountStatus(result, now);
  return result;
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

async function updateDiscount(id, patch = {}, onInvalidateCache = null) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid discount ID format.");
  }

  const discount = await Discount.findById(id);
  if (!discount) {
    throw fail(404, "Discount promotion not found.");
  }

  if (patch.discountPercentage !== undefined) {
    const pct = Number(patch.discountPercentage);
    if (isNaN(pct) || pct < 1 || pct > 90) {
      throw fail(400, "Discount percentage must be between 1% and 90%.");
    }
    discount.discountPercentage = Math.round(pct);
    discount.discountedPrice = Math.round(discount.originalPrice * (1 - discount.discountPercentage / 100));
  }

  if (patch.startDate !== undefined) {
    const startDt = new Date(patch.startDate);
    if (isNaN(startDt.getTime())) throw fail(400, "Invalid start date.");
    discount.startDate = startDt;
  }

  if (patch.endDate !== undefined) {
    const endDt = new Date(patch.endDate);
    if (isNaN(endDt.getTime())) throw fail(400, "Invalid expiry date.");
    discount.endDate = endDt;
  }

  if (discount.endDate <= discount.startDate) {
    throw fail(400, "Expiry date must be strictly after start date.");
  }

  if (typeof patch.note === "string") {
    discount.note = patch.note.trim().slice(0, 300);
  }
  if (typeof patch.image === "string") {
    discount.image = patch.image.trim().slice(0, 600);
  }
  if (patch.status === "active" || patch.status === "revoked") {
    discount.status = patch.status;
  }

  await discount.save();

  const now = new Date();
  const isCurrentlyActive = discount.status === "active" && discount.startDate <= now && now < discount.endDate;
  await MenuItem.findByIdAndUpdate(discount.menuItemId, {
    discountPercentage: isCurrentlyActive ? discount.discountPercentage : 0,
    discountedPrice: isCurrentlyActive ? discount.discountedPrice : null,
    discountExpiresAt: isCurrentlyActive ? discount.endDate : null,
  });

  if (typeof onInvalidateCache === "function") {
    onInvalidateCache();
  }

  const result = discount.toObject();
  result.status = computeDiscountStatus(result, now);
  return result;
}

module.exports = {
  computeDiscountStatus,
  getEffectiveDiscountsMap,
  listDiscounts,
  createDiscount,
  updateDiscount,
  revokeDiscount,
};
