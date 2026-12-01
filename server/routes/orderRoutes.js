const express = require("express");
const { getPublicOrderByNumber, lookupPublicOrder } = require("../services/cafeData");

const router = express.Router();

const ORDER_NUMBER_REGEX = /^CB-\d{4}-[A-Za-z0-9]{3,10}$/;

// Public Order Status Lookup (requires BOTH orderNumber AND matching email or phone)
router.get("/lookup", async (req, res) => {
  const orderNumber = typeof req.query.orderNumber === "string" ? req.query.orderNumber.trim() : "";
  const email = typeof req.query.email === "string" ? req.query.email.trim() : "";
  const phone = typeof req.query.phone === "string" ? req.query.phone.trim() : "";

  if (!orderNumber) {
    return res.status(400).json({ message: "Order number is required." });
  }
  if (!email && !phone) {
    return res.status(400).json({ message: "Verification email or phone number is required." });
  }

  try {
    const order = await lookupPublicOrder(orderNumber, email, phone);
    res.json({ success: true, order });
  } catch (err) {
    // Return identical generic 404 for "not found" and "mismatch" to prevent enumeration
    const status = err.status === 400 ? 400 : 404;
    res.status(status).json({ message: err.status === 400 ? err.message : "Order not found." });
  }
});

// Public Order Tracking by Order Number (safe projection only)
router.get("/:orderNumber", async (req, res) => {
  const rawParam = req.params.orderNumber;
  if (!rawParam || typeof rawParam !== "string" || !ORDER_NUMBER_REGEX.test(rawParam.trim())) {
    return res.status(400).json({
      message: "Invalid order number format. Expected format: CB-YYYY-XXXX (e.g. CB-2026-101)",
    });
  }

  try {
    const order = await getPublicOrderByNumber(rawParam.trim());
    res.json(order);
  } catch (err) {
    const status = err.status || 404;
    res.status(status).json({
      message: err.message || "We could not find this order.",
    });
  }
});

module.exports = router;
