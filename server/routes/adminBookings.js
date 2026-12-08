const express = require("express");
const { parseBookingStatus, cleanText } = require("../utils/sanitize");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const { listBookings, updateBookingStatus, deleteBooking } = require("../services/cafeData");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    res.json(await listBookings());
  } catch (err) {
    console.error("Admin bookings load error:", err);
    res.status(500).json({ message: "Could not load bookings." });
  }
});

router.patch("/:id", async (req, res) => {
  const parsed = parseBookingStatus(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  const adminMessage = cleanText(req.body.adminMessage || "", 500);

  try {
    const updated = await updateBookingStatus(req.params.id, parsed.value.status, adminMessage, "Admin");
    recordEvent({
      type: "BOOKING_STATUS_CHANGED",
      category: "booking",
      severity: parsed.value.status === "confirmed" ? "success" : parsed.value.status === "rejected" ? "warning" : "info",
      message: `Reservation for "${updated.name}" updated to "${parsed.value.status}"`,
      ip: cleanIp(req),
      details: {
        bookingId: updated._id,
        bookingRef: updated.bookingRef,
        guest: updated.name,
        date: updated.date,
        time: updated.time,
        status: parsed.value.status,
        adminMessage: adminMessage || null,
      },
    });
    res.json(updated);
  } catch (err) {
    const status = err.status || 400;
    res.status(status).json({ message: status >= 500 ? "Could not update booking." : err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deleted = await deleteBooking(req.params.id);
    recordEvent({
      type: "BOOKING_DELETED",
      category: "booking",
      severity: "warning",
      message: `Reservation for "${deleted.name}" permanently deleted`,
      ip: cleanIp(req),
      details: {
        bookingId: deleted._id,
        bookingRef: deleted.bookingRef,
        guest: deleted.name,
        date: deleted.date,
        time: deleted.time,
        status: deleted.status,
      },
    });
    res.json({ ok: true, id: String(deleted._id) });
  } catch (err) {
    const status = err.status || 400;
    res.status(status).json({ message: status >= 500 ? "Could not delete booking." : err.message });
  }
});

module.exports = router;
