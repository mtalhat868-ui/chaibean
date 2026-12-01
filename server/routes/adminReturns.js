const express = require("express");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const { listReturns, updateReturnStatus } = require("../services/cafeData");

const router = express.Router();

// List all returns and cancellations
router.get("/", async (req, res) => {
  try {
    const returns = await listReturns();
    res.json({ returns });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Could not load return requests." });
  }
});

// Update return or cancellation status
router.patch("/:id", async (req, res) => {
  const { status, returnStatus, returnReason } = req.body || {};

  try {
    const updated = await updateReturnStatus(req.params.id, {
      status,
      returnStatus,
      returnReason,
    });

    recordEvent({
      type: "RETURN_STATUS_CHANGED",
      category: "order",
      severity: "warning",
      message: `Return/cancellation status updated for order ${updated.orderNumber}`,
      ip: cleanIp(req),
      details: {
        orderNumber: updated.orderNumber,
        status: updated.status,
        returnStatus: updated.returnStatus,
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not update return status." });
  }
});

module.exports = router;
