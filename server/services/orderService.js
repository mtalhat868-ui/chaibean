const crypto = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const MenuItem = require("../models/MenuItem");
const { getEffectiveDiscountsMap } = require("./discountService");
const { invalidateOverviewCache } = require("./analyticsService");
const { emitNotification, broadcastEvent } = require("./notificationService");
const {
  canTransitionOrderStatus,
  getAllowedNextOrderStatuses,
  parseOrderStatusUpdate,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  getCafeDateTime,
  isRealDate,
  isWithinAdvanceWindow,
} = require("../utils/sanitize");
const {
  getOpeningWindowForDate,
  isWithinOperatingHours,
  getMaxAdvanceDays,
} = require("../data/cafeHours");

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

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const randomSuffix = crypto.randomInt(100000, 999999);
  return `CB-${year}-${randomSuffix}`;
}

function buildOrderFilterQuery(filters = {}) {
  const query = {};
  if (filters.status && filters.status !== "all") {
    query.status = filters.status;
  }
  if (filters.orderType && filters.orderType !== "all") {
    query.orderType = filters.orderType;
  }
  if (filters.search && typeof filters.search === "string" && filters.search.trim()) {
    const s = escapeRegex(filters.search.trim().slice(0, 100));
    query.$or = [
      { orderNumber: new RegExp(s, "i") },
      { customerName: new RegExp(s, "i") },
      { customerPhone: new RegExp(s, "i") },
    ];
  }
  return query;
}

async function listOrders(filters = {}) {
  checkDatabase();
  const query = buildOrderFilterQuery(filters);

  const page = Math.max(1, parseInt(filters.page, 10) || 1);
  const limit = Math.min(Math.max(1, parseInt(filters.limit, 10) || 100), 200);

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return orders.map((o) => ({
    ...o,
    allowedNext: getAllowedNextOrderStatuses(o.status),
  }));
}

async function countOrders(filters = {}) {
  checkDatabase();
  const query = buildOrderFilterQuery(filters);
  if (typeof Order.countDocuments === "function") {
    return await Order.countDocuments(query);
  }
  return 0;
}

async function getOrderById(id) {
  checkDatabase();

  if (mongoose.isValidObjectId(id)) {
    const order = await Order.findById(id).lean();
    if (order) {
      return { ...order, allowedNext: getAllowedNextOrderStatuses(order.status) };
    }
  }

  const byNumber = await Order.findOne({ orderNumber: String(id).trim() }).lean();
  if (byNumber) {
    return { ...byNumber, allowedNext: getAllowedNextOrderStatuses(byNumber.status) };
  }

  throw fail(404, "Order not found.");
}

/**
 * Public Order Tracking: safe projection only.
 * NEVER returns customer email or phone.
 */
async function getPublicOrderByNumber(orderNumber) {
  if (typeof orderNumber !== "string" || !orderNumber.trim()) {
    throw fail(400, "Invalid order number format.");
  }

  checkDatabase();
  const cleanNumber = orderNumber.trim();
  const order = await Order.findOne({ orderNumber: cleanNumber }).lean();

  if (!order) {
    throw fail(404, "We could not find this order.");
  }

  return {
    orderNumber: order.orderNumber,
    orderType: order.orderType || "dine-in",
    status: order.status,
    items: (order.items || []).map((it) => ({
      name: it.name,
      quantity: it.quantity,
      price: it.price,
    })),
    subtotal: order.subtotal,
    discountAmount: order.discountAmount || 0,
    totalAmount: order.totalAmount,
    tableNumber: order.tableNumber || "Takeaway",
    pickupDate: order.pickupDate || "",
    pickupTime: order.pickupTime || "",
    adminMessage: order.adminMessage || "",
    adminMessageAt: order.adminMessageAt || null,
    createdAt: order.createdAt,
  };
}

/**
 * Public Order Lookup: requires BOTH orderNumber AND matching email or phone.
 * Returns identical generic 404 for "not found" and "mismatch" to prevent enumeration.
 */
async function lookupPublicOrder(orderNumber, email, phone) {
  if (typeof orderNumber !== "string" || !orderNumber.trim()) {
    throw fail(400, "Order number is required.");
  }
  const cleanNumber = orderNumber.trim();
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? normalizePhone(phone) : "";

  if (!cleanEmail && !cleanPhone) {
    throw fail(400, "Verification email or phone number is required.");
  }

  checkDatabase();
  const order = await Order.findOne({ orderNumber: cleanNumber }).lean();

  // Return identical generic 404 for both not found and mismatch
  if (!order) {
    throw fail(404, "Order not found.");
  }

  const orderEmail = (order.customerEmail || "").trim().toLowerCase();
  const orderPhone = normalizePhone(order.customerPhone || "");

  let matched = false;
  if (cleanEmail && orderEmail && orderEmail === cleanEmail) {
    matched = true;
  }
  if (cleanPhone && orderPhone && orderPhone === cleanPhone) {
    matched = true;
  }

  if (!matched) {
    throw fail(404, "Order not found.");
  }

  return {
    orderNumber: order.orderNumber,
    orderType: order.orderType || "dine-in",
    status: order.status,
    items: (order.items || []).map((it) => ({
      name: it.name,
      quantity: it.quantity,
      price: it.price,
    })),
    subtotal: order.subtotal,
    discountAmount: order.discountAmount || 0,
    totalAmount: order.totalAmount,
    tableNumber: order.tableNumber || "Takeaway",
    pickupDate: order.pickupDate || "",
    pickupTime: order.pickupTime || "",
    adminMessage: order.adminMessage || "",
    adminMessageAt: order.adminMessageAt || null,
    createdAt: order.createdAt,
  };
}

/**
 * Public online ordering with server-side authoritative price calculation and strict validation.
 */
async function createPublicOrder(orderData) {
  checkDatabase();

  // Validate items array
  if (!orderData || !Array.isArray(orderData.items) || orderData.items.length === 0) {
    throw fail(400, "Your order must contain at least one item.");
  }
  if (orderData.items.length > 30) {
    throw fail(400, "Orders are limited to a maximum of 30 items per request.");
  }

  // Validate customer details
  const customerName = String(orderData.customerName || orderData.customer?.name || orderData.name || "").trim().slice(0, 100);
  const customerPhone = String(orderData.customerPhone || orderData.customer?.phone || orderData.phone || "").trim().slice(0, 30);
  const customerEmail = String(orderData.customerEmail || orderData.customer?.email || orderData.email || "").trim().slice(0, 120);
  const tableNumber = String(orderData.tableNumber || "Online / Takeaway").trim().slice(0, 50);
  const notes = String(orderData.notes || "").trim().slice(0, 400);

  if (!customerName || customerName.length < 2) {
    throw fail(400, "Please provide your full name (at least 2 letters).");
  }
  if (!isValidPhone(customerPhone)) {
    throw fail(400, "Please provide a valid contact phone number.");
  }
  if (customerEmail && !isValidEmail(customerEmail)) {
    throw fail(400, "Please provide a valid email address.");
  }

  // Validate takeaway specifics
  const isTakeaway = orderData.orderType === "takeaway";
  const pickupDate = String(orderData.pickupDate || "").trim().slice(0, 10);
  const pickupTime = String(orderData.pickupTime || "").trim().slice(0, 5);

  if (isTakeaway) {
    if (!isRealDate(pickupDate)) {
      throw fail(400, "Please select a valid pickup date (YYYY-MM-DD).");
    }
    if (!/^\d{2}:\d{2}$/.test(pickupTime)) {
      throw fail(400, "Please select a valid pickup time (HH:MM).");
    }

    const { todayStr, currentTimeStr } = getCafeDateTime();
    const maxAdvanceDays = getMaxAdvanceDays();
    if (pickupDate < todayStr) {
      throw fail(400, "Pickup date cannot be in the past.");
    }
    if (!isWithinAdvanceWindow(pickupDate, todayStr, maxAdvanceDays)) {
      throw fail(400, `Takeaway pickups can only be scheduled up to ${maxAdvanceDays} days in advance.`);
    }

    if (!isWithinOperatingHours(pickupDate, pickupTime)) {
      const win = getOpeningWindowForDate(pickupDate);
      throw fail(400, `Takeaway pickups are available between ${win.open} and ${win.lastBooking}.`);
    }

    if (pickupDate === todayStr && pickupTime <= currentTimeStr) {
      throw fail(400, "Pickup time for today must be scheduled for a future time slot.");
    }
  }

  // Fetch catalog and effective active discounts
  const catalog = await MenuItem.find({ isAvailable: true }).lean();
  const catalogMap = new Map();
  for (const item of catalog) {
    catalogMap.set(String(item._id), item);
    catalogMap.set(item.name.toLowerCase(), item);
  }

  const discountsMap = await getEffectiveDiscountsMap();
  const validatedItems = [];
  let calculatedSubtotal = 0;
  let calculatedDiscount = 0;

  for (const requested of orderData.items) {
    if (!requested || typeof requested !== "object") {
      throw fail(400, "Invalid item structure in order request.");
    }

    const product = catalogMap.get(String(requested.menuItemId)) || catalogMap.get(String(requested.name || "").toLowerCase());
    if (!product) {
      throw fail(400, `Item "${requested.name || requested.menuItemId}" is not currently available.`);
    }

    const qty = Math.max(1, Math.min(50, parseInt(requested.quantity, 10) || 1));
    const originalPrice = product.price;

    // H5: Compute effective price from LIVE product price and discount percentage at order time
    const activeDiscount = discountsMap.get(String(product._id));
    let effectivePrice = originalPrice;
    if (activeDiscount && Number.isFinite(Number(activeDiscount.discountPercentage))) {
      effectivePrice = Math.max(
        0,
        Math.round(originalPrice * (1 - Number(activeDiscount.discountPercentage) / 100))
      );
    }

    const lineOriginalTotal = originalPrice * qty;
    const lineEffectiveTotal = effectivePrice * qty;

    calculatedSubtotal += lineOriginalTotal;
    calculatedDiscount += Math.max(0, lineOriginalTotal - lineEffectiveTotal);

    validatedItems.push({
      menuItemId: String(product._id),
      name: product.name,
      price: effectivePrice,
      quantity: qty,
      category: product.category,
    });
  }

  const totalAmount = Math.max(0, calculatedSubtotal - calculatedDiscount);

  let orderNumber = generateOrderNumber();
  const newOrderDoc = {
    orderNumber,
    customerName,
    customerEmail,
    customerPhone,
    tableNumber,
    items: validatedItems,
    subtotal: calculatedSubtotal,
    discountAmount: calculatedDiscount,
    totalAmount,
    status: "pending",
    returnReason: "",
    returnStatus: "none",
    notes,
    messagesSent: [],
    orderType: isTakeaway ? "takeaway" : "dine-in",
    pickupDate: isTakeaway ? pickupDate : "",
    pickupTime: isTakeaway ? pickupTime : "",
  };

  let attempts = 0;
  while (attempts < 5) {
    try {
      newOrderDoc.orderNumber = generateOrderNumber();
      const created = await Order.create(newOrderDoc);
      invalidateOverviewCache();
      const obj = created.toObject();
      emitNotification({
        kind: isTakeaway ? "takeaway_order" : "dinein_order",
        title: isTakeaway ? "New Takeaway Order" : "New Café Order",
        customerName: obj.customerName,
        reference: obj.orderNumber,
        targetId: String(obj._id),
        summary: `Rs ${obj.totalAmount} · ${(obj.items || []).length} item(s)`,
      }).catch(() => {});
      return obj;
    } catch (err) {
      if (err.code === 11000 && attempts < 4) {
        attempts++;
        continue;
      }
      throw fail(500, "Could not complete order at this time. Please try again.");
    }
  }
}

async function updateOrderStatus(id, nextStatus, details = {}) {
  checkDatabase();

  if (typeof details === "string") {
    details = { adminMessage: details };
  }

  const currentOrder = await getOrderById(id);
  const validation = parseOrderStatusUpdate(
    { status: nextStatus, returnReason: details.returnReason },
    currentOrder.status
  );
  if (validation.error) {
    throw fail(400, validation.error);
  }

  const safePatch = { status: nextStatus };
  if (typeof details.returnReason === "string") {
    safePatch.returnReason = details.returnReason.slice(0, 400);
  }
  if (typeof details.notes === "string") {
    safePatch.notes = details.notes.slice(0, 400);
  }
  if (typeof details.adminMessage === "string" && details.adminMessage.trim()) {
    safePatch.adminMessage = details.adminMessage.trim().slice(0, 500);
    safePatch.adminMessageAt = new Date();
  } else if (nextStatus === "rejected") {
    safePatch.adminMessage = "Unfortunately, your order could not be fulfilled and has been rejected. Please contact the café for assistance.";
    safePatch.adminMessageAt = new Date();
  }
  if (nextStatus === "returned") {
    safePatch.returnStatus = "refunded";
  }

  const updated = await Order.findByIdAndUpdate(currentOrder._id, safePatch, { new: true });
  if (!updated) {
    throw fail(404, "Order not found.");
  }
  invalidateOverviewCache();
  const obj = updated.toObject();
  broadcastEvent("data_changed", { entity: "order", id: String(obj._id), status: obj.status });
  return { ...obj, allowedNext: getAllowedNextOrderStatuses(obj.status) };
}

async function sendCustomerMessage(id, message, sender = "ChaiBean Desk") {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid order ID.");
  }

  if (!message || typeof message !== "string" || !message.trim()) {
    throw fail(400, "Message text cannot be empty.");
  }

  const cleanMessage = message.trim().slice(0, 500);
  const cleanSender = String(sender || "ChaiBean Desk").trim().slice(0, 80);

  const order = await Order.findById(id);
  if (!order) {
    throw fail(404, "Order not found.");
  }

  const entry = {
    message: cleanMessage,
    sender: cleanSender,
    sentAt: new Date(),
  };

  order.messagesSent.push(entry);

  await order.save();
  const orderObj = typeof order.toObject === "function" ? order.toObject() : order;
  return {
    success: true,
    message: "Customer note recorded in order dossier.",
    entry,
    order: orderObj,
  };
}

async function cancelPublicOrder(orderNumber, email, phone) {
  if (typeof orderNumber !== "string" || !orderNumber.trim()) {
    throw fail(400, "Order number is required.");
  }
  const cleanNumber = orderNumber.trim();
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPhone = typeof phone === "string" ? normalizePhone(phone) : "";

  if (!cleanEmail && !cleanPhone) {
    throw fail(400, "Verification email or phone number is required.");
  }

  checkDatabase();
  const order = await Order.findOne({ orderNumber: cleanNumber });
  if (!order) {
    throw fail(404, "Order not found.");
  }

  const orderEmail = (order.customerEmail || "").trim().toLowerCase();
  const orderPhone = normalizePhone(order.customerPhone || "");
  const matched =
    (cleanEmail && orderEmail && orderEmail === cleanEmail) ||
    (cleanPhone && orderPhone && orderPhone === cleanPhone);

  if (!matched) {
    throw fail(404, "Order not found.");
  }

  if (order.status !== "pending") {
    throw fail(400, `Only pending orders can be cancelled (current status: "${order.status}").`);
  }

  order.status = "cancelled";
  await order.save();
  invalidateOverviewCache();

  return {
    orderNumber: order.orderNumber,
    orderType: order.orderType || "dine-in",
    status: order.status,
  };
}

module.exports = {
  generateOrderNumber,
  listOrders,
  countOrders,
  getOrderById,
  getPublicOrderByNumber,
  lookupPublicOrder,
  cancelPublicOrder,
  createPublicOrder,
  updateOrderStatus,
  sendCustomerMessage,
};
