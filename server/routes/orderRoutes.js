const express = require("express");
const { lookupPublicOrder, cancelPublicOrder } = require("../services/cafeData");
const { sendPublicError } = require("../utils/publicError");

const router = express.Router();

const ORDER_NUMBER_REGEX = /^CB-\d{4}-\d{6}$/;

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

// Public Pending Order Cancellation (requires orderNumber + matching email or phone)
router.post("/cancel", async (req, res) => {
  const orderNumber = typeof req.body?.orderNumber === "string" ? req.body.orderNumber.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : "";

  try {
    const order = await cancelPublicOrder(orderNumber, email, phone);
    res.json({ success: true, order });
  } catch (err) {
    return sendPublicError(res, err, "Could not cancel order.");
  }
});

// Public Order Tracking by Order Number (M3: requires same email/phone verification as /lookup)
router.get("/:orderNumber", async (req, res) => {
  const rawParam = req.params.orderNumber;
  if (!rawParam || typeof rawParam !== "string" || !ORDER_NUMBER_REGEX.test(rawParam.trim())) {
    return res.status(400).json({
      message: "Invalid order number format. Expected format: CB-YYYY-###### (e.g. CB-2026-123456)",
    });
  }

  const email = typeof req.query.email === "string" ? req.query.email.trim() : "";
  const phone = typeof req.query.phone === "string" ? req.query.phone.trim() : "";
  if (!email && !phone) {
    return res.status(400).json({
      message: "Verification email or phone number is required to view order details.",
    });
  }

  try {
    const order = await lookupPublicOrder(rawParam.trim(), email, phone);
    res.json(order);
  } catch (err) {
    const status = err.status === 400 ? 400 : 404;
    res.status(status).json({
      message: err.status === 400 ? err.message : "Order not found.",
    });
  }
});

module.exports = router;
