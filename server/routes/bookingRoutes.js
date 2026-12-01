const express = require("express");
const { parseBooking } = require("../utils/sanitize");
const { createBooking, lookupBooking, cancelPublicBooking } = require("../services/cafeData");
const { sendPublicError } = require("../utils/publicError");

const router = express.Router();

// Public Table Reservation Booking Submission
router.post("/", async (req, res) => {
  const parsed = parseBooking(req.body);
  if (parsed.isSpam) {
    return res.status(201).json({
      success: true,
      message: "Table reservation request received. Our concierge will review and confirm your table.",
      booking: { _id: "cb_silent_" + Date.now(), name: req.body?.name || "Guest", status: "pending", bookingRef: "PENDING" },
    });
  }
  if (parsed.error) {
    return res.status(400).json({ message: parsed.error });
  }

  try {
    const booking = await createBooking(parsed.value);
    res.status(201).json({
      success: true,
      message: "Table reservation request received. Our concierge will review and confirm your table.",
      booking: {
        _id: booking._id,
        bookingRef: booking.bookingRef,
        name: booking.name,
        email: booking.email,
        date: booking.date,
        time: booking.time,
        guests: booking.guests,
        status: booking.status,
      },
    });
  } catch (err) {
    const status = err.status || 400;
    res.status(status).json({ message: err.message || "Could not complete reservation at this time." });
  }
});

// Public Booking Status Lookup (customer checks their own booking)
router.get("/lookup", async (req, res) => {
  const ref = typeof req.query?.ref === "string" ? req.query.ref.trim() : "";
  const email = typeof req.query?.email === "string" ? req.query.email.trim() : "";
  const phone = typeof req.query?.phone === "string" ? req.query.phone.trim() : "";

  if (!ref) return res.status(400).json({ message: "Booking reference (ref) is required." });
  if (!email && !phone) return res.status(400).json({ message: "Please provide email or phone to verify your booking." });

  try {
    const booking = await lookupBooking(ref, email, phone);
    res.json({ success: true, booking });
  } catch (err) {
    return sendPublicError(res, err, "Could not look up booking.");
  }
});

// Public Booking Cancellation (verified by ref + email or phone)
router.post("/cancel", async (req, res) => {
  const ref = typeof req.body?.ref === "string" ? req.body.ref.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";

  try {
    const booking = await cancelPublicBooking(ref, email, phone);
    res.json({ success: true, booking });
  } catch (err) {
    return sendPublicError(res, err, "Could not cancel booking.");
  }
});

module.exports = router;
