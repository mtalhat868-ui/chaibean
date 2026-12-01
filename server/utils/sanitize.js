const mongoose = require("mongoose");
const {
  getOpeningWindowForDate,
  isWithinOperatingHours,
  getMaxAdvanceDays,
} = require("../data/cafeHours");

const MENU_CATEGORIES = ["Coffee", "Chai", "Cold Drinks", "Snacks"];
const BOOKING_STATUSES = ["pending", "confirmed", "rejected", "cancelled"];
const ORDER_STATUSES = ["pending", "confirmed", "ready", "completed", "rejected", "cancelled", "returned"];
const RETURN_STATUSES = ["none", "requested", "approved", "rejected", "refunded"];
const REPORT_CATEGORIES = [
  "Service Quality",
  "Food & Drink",
  "Table Reservation",
  "Billing",
  "Ambience",
  "General Feedback",
];

// In-memory cache for duplicate submission detection (hash -> timestamp)
const recentSubmissions = new Map();
setInterval(() => {
  const cutoff = Date.now() - 30 * 1000; // 30-second deduplication window
  for (const [key, ts] of recentSubmissions.entries()) {
    if (ts < cutoff) recentSubmissions.delete(key);
  }
}, 60 * 1000).unref();

function isRecentlySubmitted(key) {
  const ts = recentSubmissions.get(key);
  if (!ts) return false;
  if (Date.now() - ts > 30 * 1000) {
    recentSubmissions.delete(key);
    return false;
  }
  return true;
}

function registerSubmission(key) {
  if (key) {
    recentSubmissions.set(key, Date.now());
  }
}

function releaseSubmission(key) {
  if (key) {
    recentSubmissions.delete(key);
  }
}

function cleanText(value, max = 200) {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isValidPhone(phone) {
  if (!phone || typeof phone !== "string") return false;
  return /^[0-9+\-\s()]{7,20}$/.test(phone.trim());
}

/**
 * Normalizes a phone number for consistent comparison/lookup without altering stored formatting.
 * Strips spaces, hyphens, parentheses, and dots while preserving leading '+' if present.
 */
function normalizePhone(phone) {
  if (typeof phone !== "string") return "";
  return phone.trim().replace(/[\s\-().]/g, "");
}

function isHttpUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isRealDate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

function isWithinAdvanceWindow(dateStr, todayStr, maxDays = getMaxAdvanceDays()) {
  if (!isRealDate(dateStr) || !isRealDate(todayStr)) return false;
  const [y1, m1, d1] = todayStr.split("-").map(Number);
  const [y2, m2, d2] = dateStr.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  const diffDays = Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
  return diffDays >= 0 && diffDays <= maxDays;
}

function getCafeDateTime(now = new Date()) {
  const timeZone = process.env.CAFE_TIMEZONE || "Asia/Karachi";
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = formatter.formatToParts(now);
    const m = {};
    for (const p of parts) m[p.type] = p.value;
    const hour = m.hour === "24" ? "00" : m.hour;
    return {
      todayStr: `${m.year}-${m.month}-${m.day}`,
      currentTimeStr: `${hour}:${m.minute}`,
    };
  } catch {
    return {
      todayStr: now.toISOString().slice(0, 10),
      currentTimeStr: now.toISOString().slice(11, 16),
    };
  }
}

/**
 * Validates public table reservations.
 * Checks date in the future, opening hours (08:00 - 22:30), guest count (1-20),
 * honeypot trap, and duplicate submission.
 */
function parseBooking(body = {}) {
  // Honeypot field check: silently flag spam submission
  if (body._gotcha || body.website || body.honeypot) {
    return { isSpam: true };
  }

  const name = cleanText(body.name, 80);
  const email = cleanText(body.email, 120);
  const phone = cleanText(body.phone, 20);
  const date = cleanText(body.date, 10);
  const time = cleanText(body.time, 5);
  const note = cleanText(body.note, 300);
  const guests = Number.parseInt(body.guests, 10);

  const errors = [];
  if (name.length < 2) errors.push("Please provide a valid name (at least 2 letters).");
  if (email && !isValidEmail(email)) errors.push("Please provide a valid email address.");
  if (!isValidPhone(phone)) errors.push("Please provide a valid contact phone number.");

  const { todayStr, currentTimeStr } = getCafeDateTime();
  const maxAdvanceDays = getMaxAdvanceDays();

  if (!isRealDate(date)) {
    errors.push("Please choose a valid reservation date.");
  } else if (date < todayStr) {
    errors.push("Reservations cannot be booked for a date in the past.");
  } else if (!isWithinAdvanceWindow(date, todayStr, maxAdvanceDays)) {
    errors.push(`Reservations can only be booked up to ${maxAdvanceDays} days in advance.`);
  }

  if (!/^\d{2}:\d{2}$/.test(time)) {
    errors.push("Please choose a valid reservation time (HH:MM).");
  } else if (!isWithinOperatingHours(date, time)) {
    const win = getOpeningWindowForDate(date);
    errors.push(`Café reservations are available between ${win.open} and ${win.lastBooking}.`);
  } else if (date === todayStr && time <= currentTimeStr) {
    errors.push("Reservations for today must be booked for a future time slot.");
  }

  if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
    errors.push("Number of guests must be between 1 and 20.");
  }

  // Duplicate submission check
  const submissionKey = `booking:${phone}:${date}:${time}`;
  if (recentSubmissions.has(submissionKey)) {
    errors.push("A reservation request for this phone number, date, and time was just submitted. Please wait a moment.");
  } else if (errors.length === 0) {
    recentSubmissions.set(submissionKey, Date.now());
  }

  return errors.length
    ? { error: errors[0] }
    : { value: { name, email, phone, date, time, guests, note } };
}

/**
 * Validates public customer feedback / complaints.
 */
function parseReport(body = {}) {
  // Honeypot field check: silently flag spam submission
  if (body._gotcha || body.website || body.honeypot) {
    return { isSpam: true };
  }

  const customerName = cleanText(body.customerName, 80);
  const customerEmail = cleanText(body.customerEmail, 80);
  const customerPhone = cleanText(body.customerPhone, 20);
  const category = cleanText(body.category, 40);
  const message = cleanText(body.message, 1000);
  const relatedOrderId = cleanText(body.relatedOrderId, 40);

  const errors = [];
  if (customerName.length < 2) errors.push("Please provide your name (at least 2 letters).");
  if (!message || message.length < 5) errors.push("Please provide feedback message (at least 5 characters).");
  if (!REPORT_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${REPORT_CATEGORIES.join(", ")}`);
  }
  if (customerEmail && !isValidEmail(customerEmail)) {
    errors.push("Please provide a valid email address.");
  }
  if (customerPhone && !isValidPhone(customerPhone)) {
    errors.push("Please provide a valid phone number.");
  }

  // Duplicate submission check (registered only after DB save succeeds)
  const submissionKey = `report:${customerEmail || customerPhone || customerName}:${message.slice(0, 30)}`;
  if (isRecentlySubmitted(submissionKey)) {
    errors.push("This feedback was recently submitted. Thank you for your patience.");
  }

  return errors.length
    ? { error: errors[0] }
    : {
        value: {
          customerName,
          customerEmail,
          customerPhone,
          category,
          message,
          relatedOrderId,
          submissionKey,
        },
      };
}

/**
 * Validates menu product creation & update.
 */
function parseMenuItem(body = {}) {
  const name = cleanText(body.name, 80);
  const category = cleanText(body.category, 30);
  const description = cleanText(body.description, 400);
  const image = cleanText(body.image, 600);
  const price = Number(body.price);
  const isAvailable = body.isAvailable !== false;

  const errors = [];
  if (name.length < 2) errors.push("Enter a valid product name (at least 2 characters).");
  if (!MENU_CATEGORIES.includes(category)) {
    errors.push(`Choose a valid category: ${MENU_CATEGORIES.join(", ")}.`);
  }
  if (!Number.isFinite(price) || price < 0 || price > 500000) {
    errors.push("Price must be a valid number between 0 and 500,000.");
  }
  if (image && !isHttpUrl(image) && !image.startsWith("/images/") && !image.startsWith("/uploads/")) {
    errors.push("Image must be a valid HTTP(S) URL or local image path.");
  }

  return errors.length
    ? { error: errors[0] }
    : { value: { name, category, description, image, price, isAvailable } };
}

/**
 * Validates discount promotion creation.
 */
function parseDiscount(body = {}) {
  const menuItemId = cleanText(body.menuItemId, 60);
  const discountPercentage = Number(body.discountPercentage);
  const note = cleanText(body.note, 200);
  const image = cleanText(body.image, 600);

  const errors = [];
  if (!menuItemId) errors.push("Product selection is required for discount.");
  if (!Number.isFinite(discountPercentage) || discountPercentage < 1 || discountPercentage > 90) {
    errors.push("Discount percentage must be between 1% and 90%.");
  }
  if (image && !isHttpUrl(image) && !image.startsWith("/images/") && !image.startsWith("/uploads/")) {
    errors.push("Promo image must be a valid HTTP(S) URL or uploaded image path.");
  }

  if (!body.startDate || !body.endDate) {
    errors.push("Start date and expiry date are required.");
    return { error: errors[0] };
  }

  const start = new Date(body.startDate);
  const end = new Date(body.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    errors.push("Invalid date format provided for discount period.");
    return { error: errors[0] };
  }

  if (end <= start) {
    errors.push("Discount expiry date must be strictly after the start date.");
  }

  if (end.getTime() <= Date.now()) {
    errors.push("Discount expiry date cannot be in the past.");
  }

  return errors.length
    ? { error: errors[0] }
    : {
        value: {
          menuItemId,
          discountPercentage,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          note,
          image,
        },
      };
}

/**
 * Validates booking status change.
 */
function parseBookingStatus(body = {}) {
  const status = cleanText(body.status, 20);
  if (!BOOKING_STATUSES.includes(status)) {
    return { error: `Invalid booking status. Allowed: ${BOOKING_STATUSES.join(", ")}` };
  }
  return { value: { status } };
}

/**
 * Validates order status transitions according to the strict state machine.
 */
const ALLOWED_ORDER_TRANSITIONS = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["ready", "completed", "cancelled"],
  ready: ["completed", "cancelled"],
  completed: ["returned"],
  rejected: [],
  cancelled: [],
  returned: [],
};

function getAllowedNextOrderStatuses(currentStatus) {
  return [...(ALLOWED_ORDER_TRANSITIONS[currentStatus] || [])];
}

function canTransitionOrderStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

function parseOrderStatusUpdate(body = {}, currentStatus = null) {
  const status = cleanText(body.status, 20);
  const returnReason = cleanText(body.returnReason, 300);

  if (!ORDER_STATUSES.includes(status)) {
    return { error: `Invalid order status. Allowed: ${ORDER_STATUSES.join(", ")}` };
  }

  if (currentStatus && !canTransitionOrderStatus(currentStatus, status)) {
    return {
      error: `Illegal status transition from "${currentStatus}" to "${status}". Allowed transitions: ${(
        ALLOWED_ORDER_TRANSITIONS[currentStatus] || []
      ).join(", ") || "none"}`,
    };
  }

  return { value: { status, returnReason } };
}

/**
 * Validates return status update.
 */
function parseReturnStatus(body = {}) {
  const status = cleanText(body.status, 20);
  const returnStatus = cleanText(body.returnStatus, 20);
  const returnReason = cleanText(body.returnReason, 300);

  if (!status && !returnStatus) {
    return { error: "At least one of status or returnStatus is required." };
  }
  if (status && !ORDER_STATUSES.includes(status)) {
    return { error: `Invalid order status: ${status}` };
  }
  if (returnStatus && !RETURN_STATUSES.includes(returnStatus)) {
    return { error: `Invalid return status: ${returnStatus}` };
  }

  return { value: { status, returnStatus, returnReason } };
}

function parseId(id) {
  if (!id || typeof id !== "string") return { error: "Invalid ID provided." };
  if (mongoose.isValidObjectId(id) || id.startsWith("mem_") || id.startsWith("ord_") || id.startsWith("disc_")) {
    return { value: id };
  }
  return { error: "Invalid identifier format." };
}

module.exports = {
  cleanText,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  parseBooking,
  parseReport,
  parseMenuItem,
  parseDiscount,
  parseBookingStatus,
  parseStatus: parseBookingStatus, // backwards compatibility
  parseOrderStatusUpdate,
  parseReturnStatus,
  canTransitionOrderStatus,
  getAllowedNextOrderStatuses,
  ALLOWED_ORDER_TRANSITIONS,
  isRealDate,
  isWithinAdvanceWindow,
  getCafeDateTime,
  parseId,
  isRecentlySubmitted,
  registerSubmission,
  releaseSubmission,
  MENU_CATEGORIES,
  BOOKING_STATUSES,
  ORDER_STATUSES,
  RETURN_STATUSES,
  REPORT_CATEGORIES,
};
