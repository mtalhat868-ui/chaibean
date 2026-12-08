const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const { generateBookingRef } = require("../models/Booking");
const { BOOKING_STATUSES, normalizePhone, isRealDate, registerSubmission } = require("../utils/sanitize");
const { invalidateOverviewCache } = require("./analyticsService");
const { emitNotification, broadcastEvent } = require("./notificationService");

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

const MAX_CAPACITY_PER_SLOT = 30; // Maximum guests seated per 30-minute reservation window

/**
 * Requirement 9: Accurately converts café local time (Asia/Karachi) to UTC.
 */
function parseCafeDateTimeToUtc(dateStr, timeStr, timeZone = process.env.CAFE_TIMEZONE || "Asia/Karachi") {
  if (!isRealDate(dateStr) || typeof timeStr !== "string" || !/^\d{2}:\d{2}$/.test(timeStr)) {
    throw fail(400, "Invalid reservation date or time.");
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw fail(400, "Invalid reservation time.");
  }
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute));

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const tzParts = formatter.formatToParts(utcGuess);
    const offsetPart = tzParts.find((p) => p.type === "timeZoneName")?.value || "GMT+05:00";
    const match = offsetPart.match(/GMT([+-])(\d{1,2}):?(\d{2})?/);
    let offsetMinutes = 5 * 60; // Asia/Karachi (PKT) UTC+5 default
    if (match) {
      const sign = match[1] === "+" ? 1 : -1;
      const h = parseInt(match[2], 10);
      const m = match[3] ? parseInt(match[3], 10) : 0;
      offsetMinutes = sign * (h * 60 + m);
    }
    return new Date(Date.UTC(year, month - 1, day, hour, minute) - offsetMinutes * 60000);
  } catch {
    return new Date(Date.UTC(year, month - 1, day, hour, minute) - 5 * 60 * 60000);
  }
}

async function createBooking(data) {
  checkDatabase();

  const dateTimeUtc = parseCafeDateTimeToUtc(data.date, data.time);
  const cleanPhone = String(data.phone || "").trim();
  const cleanEmail = String(data.email || "").trim().toLowerCase();
  const guestCount = Number.parseInt(data.guests, 10) || 1;

  // Requirement 9: Capacity check for slot + double-booking check (including formatted phone numbers)
  const slotBookings = await Booking.find({
    date: data.date,
    time: data.time,
    status: { $in: ["pending", "confirmed"] },
  }).lean();

  const normalizedInputPhone = normalizePhone(cleanPhone);
  const existingBooking = slotBookings.find(
    (b) =>
      (normalizedInputPhone && normalizePhone(b.phone) === normalizedInputPhone) ||
      (cleanEmail && b.email && b.email.toLowerCase() === cleanEmail)
  );
  if (existingBooking) {
    throw fail(409, "You already have an active table reservation request for this time slot.");
  }

  const totalBookedGuests = slotBookings.reduce((sum, b) => sum + (b.guests || 0), 0);
  if (totalBookedGuests + guestCount > MAX_CAPACITY_PER_SLOT) {
    throw fail(400, "Sorry, we are fully booked for this time slot. Please choose another time or date.");
  }

  const entry = {
    bookingRef: generateBookingRef(),
    name: data.name,
    email: cleanEmail,
    phone: cleanPhone,
    date: data.date,
    time: data.time,
    dateTimeUtc,
    guests: guestCount,
    note: data.note || "",
    status: "pending",
    adminMessage: "",
    adminMessageAt: null,
    statusHistory: [
      {
        status: "pending",
        changedBy: "Customer",
        changedAt: new Date(),
        message: "Booking submitted",
      },
    ],
  };

  let attempts = 0;
  while (attempts < 5) {
    try {
      entry.bookingRef = generateBookingRef();
      const booking = await Booking.create(entry);
      registerSubmission(
        data.submissionKey || `booking:${cleanPhone}:${data.date}:${data.time}`
      );
      invalidateOverviewCache();
      const obj = booking.toObject();
      emitNotification({
        kind: "table_booking",
        title: "New Table Booking",
        customerName: obj.name,
        reference: obj.bookingRef,
        targetId: String(obj._id),
        summary: `${obj.guests} guest(s) · ${obj.date} at ${obj.time}`,
      }).catch(() => {});
      return obj;
    } catch (err) {
      if (err.code === 11000 && attempts < 4) {
        attempts++;
        continue;
      }
      throw fail(500, "Could not complete reservation at this time.");
    }
  }
}

async function listBookings() {
  checkDatabase();
  const bookings = await Booking.find().sort({ date: -1, time: -1 }).lean();

  // Backfill any legacy booking records that lack a bookingRef so validation never fails
  const missingRefUpdates = [];
  for (const b of bookings) {
    if (!b.bookingRef) {
      const newRef = generateBookingRef();
      b.bookingRef = newRef;
      missingRefUpdates.push({
        updateOne: {
          filter: { _id: b._id, $or: [{ bookingRef: { $exists: false } }, { bookingRef: "" }, { bookingRef: null }] },
          update: { $set: { bookingRef: newRef } },
        },
      });
    }
  }
  if (missingRefUpdates.length > 0 && typeof Booking.bulkWrite === "function") {
    Booking.bulkWrite(missingRefUpdates).catch(() => {});
  }

  return { bookings, count: bookings.length };
}

async function updateBookingStatus(id, nextStatus, adminMessage = "", changedBy = "Staff") {
  checkDatabase();

  if (!BOOKING_STATUSES.includes(nextStatus)) {
    throw fail(400, `Invalid booking status. Allowed: ${BOOKING_STATUSES.join(", ")}`);
  }

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid booking ID.");
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw fail(404, "Booking not found.");
  }

  const now = new Date();
  const cleanAdminMsg = String(adminMessage || "").trim().slice(0, 500);

  if (!booking.bookingRef) {
    booking.bookingRef = generateBookingRef();
  }
  booking.status = nextStatus;
  if (cleanAdminMsg) {
    booking.adminMessage = cleanAdminMsg;
    booking.adminMessageAt = now;
  }
  booking.statusHistory.push({
    status: nextStatus,
    changedBy: String(changedBy || "Staff").trim().slice(0, 80),
    changedAt: now,
    message: cleanAdminMsg || `Status changed to ${nextStatus}`,
  });

  await booking.save();
  invalidateOverviewCache();
  const obj = booking.toObject();
  broadcastEvent("data_changed", { entity: "booking", id: String(obj._id), status: obj.status });
  return obj;
}

/**
 * Public Booking Status Lookup: requires booking reference and phone or email verification.
 */
async function lookupBooking(ref, email, phone) {
  if (!ref || typeof ref !== "string") {
    throw fail(400, "Booking reference is required.");
  }

  // Normalize if phone was passed as second argument
  if (email && !phone && !email.includes("@")) {
    phone = email;
    email = "";
  }

  if (!email && !phone) {
    throw fail(400, "Please provide email or phone number to verify your booking.");
  }

  checkDatabase();
  const cleanRef = ref.trim();
  const cleanEmail = email ? email.trim().toLowerCase() : "";
  const normalizedInputPhone = phone ? normalizePhone(phone) : "";

  const booking = await Booking.findOne(
    { bookingRef: { $regex: new RegExp("^" + cleanRef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i") } },
    {
      bookingRef: 1,
      name: 1,
      email: 1,
      phone: 1,
      date: 1,
      time: 1,
      dateTimeUtc: 1,
      guests: 1,
      note: 1,
      status: 1,
      adminMessage: 1,
      adminMessageAt: 1,
      createdAt: 1,
    }
  ).lean();

  if (!booking) {
    throw fail(404, "Booking not found. Please check your reference number and contact details.");
  }

  const emailMatched = cleanEmail && booking.email && booking.email.trim().toLowerCase() === cleanEmail;
  const phoneMatched =
    normalizedInputPhone && booking.phone && normalizePhone(booking.phone) === normalizedInputPhone;

  if (!emailMatched && !phoneMatched) {
    throw fail(404, "Booking not found. Please check your reference number and contact details.");
  }

  // Never expose raw contact details in public lookup response
  const { email: _e, phone: _p, ...safeBooking } = booking;
  return safeBooking;
}

async function cancelPublicBooking(ref, email, phone) {
  if (!ref || typeof ref !== "string") {
    throw fail(400, "Booking reference is required.");
  }
  if (!email && !phone) {
    throw fail(400, "Please provide email or phone number to verify your booking.");
  }

  checkDatabase();
  const cleanRef = ref.trim();
  const cleanEmail = email ? email.trim().toLowerCase() : "";
  const normalizedInputPhone = phone ? normalizePhone(phone) : "";

  const booking = await Booking.findOne({
    bookingRef: { $regex: new RegExp("^" + cleanRef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i") },
  });

  if (!booking) {
    throw fail(404, "Booking not found. Please check your reference number and contact details.");
  }

  const emailMatched = cleanEmail && booking.email && booking.email.trim().toLowerCase() === cleanEmail;
  const phoneMatched =
    normalizedInputPhone && booking.phone && normalizePhone(booking.phone) === normalizedInputPhone;

  if (!emailMatched && !phoneMatched) {
    throw fail(404, "Booking not found. Please check your reference number and contact details.");
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    throw fail(400, `Booking cannot be cancelled because its status is "${booking.status}".`);
  }

  if (!booking.bookingRef) {
    booking.bookingRef = generateBookingRef();
  }
  booking.status = "cancelled";
  booking.statusHistory.push({
    status: "cancelled",
    changedBy: "Customer",
    changedAt: new Date(),
    message: "Cancelled by customer via verified lookup",
  });
  await booking.save();
  invalidateOverviewCache();

  return {
    bookingRef: booking.bookingRef,
    name: booking.name,
    date: booking.date,
    time: booking.time,
    guests: booking.guests,
    status: booking.status,
  };
}

async function deleteBooking(id) {
  checkDatabase();

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid booking ID.");
  }

  const deleted = await Booking.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw fail(404, "Booking not found.");
  }

  invalidateOverviewCache();
  broadcastEvent("data_changed", { entity: "booking", id: String(deleted._id), deleted: true });
  return deleted;
}

module.exports = {
  parseCafeDateTimeToUtc,
  createBooking,
  listBookings,
  updateBookingStatus,
  deleteBooking,
  lookupBooking,
  cancelPublicBooking,
};
