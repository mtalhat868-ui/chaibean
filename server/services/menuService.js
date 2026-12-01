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
  if (discountRecord) {
    return {
      ...item,
      discountPercentage: discountRecord.discountPercentage,
      discountedPrice: discountRecord.discountedPrice,
      discountExpiresAt: discountRecord.endDate,
    };
  }
  return {
    ...item,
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
  try {
    checkDatabase();
    const rawItems = await MenuItem.find({ isAvailable: true }).sort({ category: 1, name: 1 }).lean();
    if (rawItems && rawItems.length > 0) {
      const discountsMap = await getEffectiveDiscountsMap();
      items = rawItems.map((item) => applyEffectiveDiscount(item, discountsMap.get(String(item._id))));
    } else {
      const defaultMenu = require("../data/defaultMenu");
      items = defaultMenu.map((item, idx) => ({ ...item, _id: `def-${idx + 1}`, isAvailable: true }));
    }
  } catch (err) {
    const defaultMenu = require("../data/defaultMenu");
    items = defaultMenu.map((item, idx) => ({ ...item, _id: `def-${idx + 1}`, isAvailable: true }));
  }

  publicMenuCache = items;
  publicMenuCacheTime = now;
  return items;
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
  invalidateMenuCache();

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

  return item.toObject();
}

async function updateMenuItem(id, patch) {
  checkDatabase();
  invalidateMenuCache();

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

  return updated.toObject();
}

async function toggleProductAvailability(id) {
  checkDatabase();
  invalidateMenuCache();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid menu item ID.");
  }

  const item = await MenuItem.findById(id);
  if (!item) {
    throw fail(404, "Menu item not found.");
  }

  item.isAvailable = !item.isAvailable;
  await item.save();
  return item.toObject();
}

async function deleteMenuItem(id) {
  checkDatabase();
  invalidateMenuCache();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid menu item ID.");
  }

  const deleted = await MenuItem.findByIdAndDelete(id);
  if (!deleted) {
    throw fail(404, "Menu item not found.");
  }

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
