const mongoose = require("mongoose");
const MenuItem = require("../models/MenuItem");
const { getEffectiveDiscountsMap } = require("./discountService");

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

let publicMenuCache = null;
let publicMenuCacheTime = 0;
const MENU_CACHE_TTL = 30000; // 30 seconds

function invalidateMenuCache() {
  publicMenuCache = null;
  publicMenuCacheTime = 0;
}

function applyEffectiveDiscount(item, discountRecord) {
  const normalizedAvailable = item.isAvailable !== false;
  if (discountRecord) {
    const pct = Number(discountRecord.discountPercentage || 0);
    const liveDiscountedPrice = Math.max(0, Math.round(Number(item.price) * (1 - pct / 100)));
    return {
      ...item,
      isAvailable: normalizedAvailable,
      discountPercentage: pct,
      discountedPrice: liveDiscountedPrice,
      discountExpiresAt: discountRecord.endDate,
    };
  }
  return {
    ...item,
    isAvailable: normalizedAvailable,
    discountPercentage: 0,
    discountedPrice: null,
    discountExpiresAt: null,
  };
}

async function listPublicMenu() {
  const now = Date.now();
  if (publicMenuCache && now - publicMenuCacheTime < MENU_CACHE_TTL) {
    return publicMenuCache;
  }

  let items = [];
  if (mongoose.connection.readyState === 1) {
    const rawItems = await MenuItem.find({}).sort({ category: 1, name: 1 }).lean();
    const discountsMap = await getEffectiveDiscountsMap();
    items = (rawItems || []).map((item) => applyEffectiveDiscount(item, discountsMap.get(String(item._id))));
    publicMenuCache = items;
    publicMenuCacheTime = now;
    return items;
  }

  // DB is disconnected: allow demo menu ONLY in explicit DEMO_MODE
  if (process.env.DEMO_MODE === "true") {
    const defaultMenu = require("../data/defaultMenu");
    items = defaultMenu.map((item, idx) => ({ ...item, _id: `def-${idx + 1}`, isAvailable: true }));
    return items;
  }

  throw fail(503, "Menu is temporarily unavailable while the server reconnects. Please try again in a moment.");
}

async function listAdminMenu(filters = {}) {
  checkDatabase();
  const query = {};
  if (filters.category && filters.category !== "all") {
    query.category = filters.category;
  }
  if (typeof filters.isAvailable === "boolean") {
    query.isAvailable = filters.isAvailable;
  }

  const rawItems = await MenuItem.find(query).sort({ category: 1, name: 1 }).lean();
  const discountsMap = await getEffectiveDiscountsMap();
  const items = rawItems.map((item) => applyEffectiveDiscount(item, discountsMap.get(String(item._id))));

  return { items, count: items.length };
}

async function createMenuItem(data) {
  checkDatabase();

  const name = String(data.name || "").trim().slice(0, 100);
  const category = String(data.category || "").trim();
  const price = Math.round(Number(data.price));
  const description = String(data.description || "").trim().slice(0, 500);
  const image = String(data.image || "").trim().slice(0, 600);
  const isAvailable = data.isAvailable !== false;

  const validCategories = ["Coffee", "Chai", "Cold Drinks", "Snacks"];
  if (!name || name.length < 2) {
    throw fail(400, "Item name must be at least 2 characters.");
  }
  if (!validCategories.includes(category)) {
    throw fail(400, `Category must be one of: ${validCategories.join(", ")}`);
  }
  if (isNaN(price) || price <= 0 || price > 100000) {
    throw fail(400, "Price must be a positive number up to Rs 100,000.");
  }

  const item = await MenuItem.create({
    name,
    category,
    price,
    description,
    image,
    isAvailable,
  });

  invalidateMenuCache();
  return item.toObject();
}

async function updateMenuItem(id, patch) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid menu item ID.");
  }

  const safePatch = {};
  if (typeof patch.name === "string") safePatch.name = patch.name.trim().slice(0, 100);
  if (typeof patch.category === "string") safePatch.category = patch.category.trim();
  if (patch.price !== undefined) safePatch.price = Math.round(Number(patch.price));
  if (typeof patch.description === "string") safePatch.description = patch.description.trim().slice(0, 500);
  if (typeof patch.image === "string") safePatch.image = patch.image.trim().slice(0, 600);
  if (typeof patch.isAvailable === "boolean") safePatch.isAvailable = patch.isAvailable;

  const updated = await MenuItem.findByIdAndUpdate(id, safePatch, { new: true, runValidators: true });
  if (!updated) {
    throw fail(404, "Menu item not found.");
  }

  invalidateMenuCache();
  return updated.toObject();
}

async function toggleProductAvailability(id, isAvailable) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid menu item ID.");
  }

  const item = await MenuItem.findById(id);
  if (!item) {
    throw fail(404, "Menu item not found.");
  }

  item.isAvailable = typeof isAvailable === "boolean" ? isAvailable : !item.isAvailable;
  await item.save();
  invalidateMenuCache();
  return item.toObject();
}

async function deleteMenuItem(id) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid menu item ID.");
  }

  const deleted = await MenuItem.findByIdAndDelete(id);
  if (!deleted) {
    throw fail(404, "Menu item not found.");
  }

  invalidateMenuCache();
  return { success: true, message: `Deleted ${deleted.name}.` };
}

module.exports = {
  invalidateMenuCache,
  listPublicMenu,
  listAdminMenu,
  createMenuItem,
  updateMenuItem,
  toggleProductAvailability,
  deleteMenuItem,
};
