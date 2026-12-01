const express = require("express");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const {
  listOrders,
  countOrders,
  getOrderById,
  updateOrderStatus,
  sendCustomerMessage,
} = require("../services/cafeData");
const { sendPublicError } = require("../utils/publicError");

const router = express.Router();

// List all orders with filters & pagination (M8)
router.get("/", async (req, res) => {
  try {
    const filters = {
      status: typeof req.query?.status === "string" ? req.query.status : "all",
      search: typeof req.query?.search === "string" ? req.query.search : "",
      page: Math.max(1, parseInt(req.query?.page, 10) || 1),
      limit: Math.min(200, Math.max(1, parseInt(req.query?.limit, 10) || 25)),
    };
    const [orders, total] = await Promise.all([
      listOrders(filters),
      countOrders(filters),
    ]);
    res.json({
      orders,
      total,
      page: filters.page,
      limit: filters.limit,
    });
  } catch (err) {
    return sendPublicError(res, err, "Could not load orders.");
  }
});

// Takeaway orders filter
router.get("/takeaway", async (req, res) => {
  try {
    const orders = await listOrders({
      status: typeof req.query?.status === "string" ? req.query.status : "all",
      search: typeof req.query?.search === "string" ? req.query.search : "",
      orderType: "takeaway",
    });
    res.json({ orders });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Could not load takeaway orders." });
  }
});


// Get single order
router.get("/:id", async (req, res) => {
  try {
    const order = await getOrderById(req.params.id);
    res.json(order);
  } catch (err) {
    res.status(err.status || 404).json({ message: err.message || "Order not found." });
  }
});

// Update order status (confirm, reject, complete, cancel, etc.)
router.patch("/:id/status", async (req, res) => {
  const { status, returnReason, notes, adminMessage } = req.body || {};
  if (!status) return res.status(400).json({ message: "Status is required." });

  try {
    const updated = await updateOrderStatus(req.params.id, status, {
      returnReason: returnReason || "",
      notes: notes || "",
      adminMessage: adminMessage || "",
    });

    recordEvent({
      type: "ORDER_STATUS_CHANGED",
      category: "order",
      severity:
        status === "confirmed" || status === "completed"
          ? "success"
          : status === "rejected" || status === "cancelled"
          ? "warning"
          : "info",
      message: `Order ${updated.orderNumber} for "${updated.customerName}" changed to "${status}"`,
      ip: cleanIp(req),
      details: {
        orderId: updated._id,
        orderNumber: updated.orderNumber,
        status,
        totalAmount: updated.totalAmount,
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not update order status." });
  }
});

// Customer messaging / internal note function
router.post("/:id/message", async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ message: "Message cannot be empty." });
  }

  const sender = req.admin?.sub || req.admin?.role || "Owner";

  try {
    const result = await sendCustomerMessage(req.params.id, message, sender);

    recordEvent({
      type: "CUSTOMER_NOTE_SAVED",
      category: "order",
      severity: "info",
      message: `Customer communication note recorded for order ${result.order.orderNumber}`,
      ip: cleanIp(req),
      details: {
        orderNumber: result.order.orderNumber,
        customerName: result.order.customerName,
        messageSnippet: message.slice(0, 60),
      },
    });

    res.json({
      success: true,
      message: "Order communication record saved successfully.",
      entry: result.message,
      order: result.order,
    });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || "Could not save communication record." });
  }
});

module.exports = router;
