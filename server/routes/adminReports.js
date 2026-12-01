const express = require("express");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const { listReports, updateReportStatus } = require("../services/cafeData");

const router = express.Router();

// List all reports and complaints
router.get("/", async (req, res) => {
  try {
    const reports = await listReports();
    res.json({ reports });
  } catch (err) {
    console.error("Reports load error:", err);
    res.status(500).json({ message: "Could not load complaints and reports." });
  }
});

// Update report status
router.patch("/:id/status", async (req, res) => {
  const { status, adminNotes } = req.body;
  if (!status) return res.status(400).json({ message: "Status is required." });

  try {
    const updated = await updateReportStatus(req.params.id, status, adminNotes || "");

    recordEvent({
      type: "REPORT_STATUS_CHANGED",
      category: "service",
      severity: status === "resolved" ? "success" : "info",
      message: `Report ${updated.reportNumber} status set to "${status}"`,
      ip: cleanIp(req),
      details: {
        reportNumber: updated.reportNumber,
        category: updated.category,
        status,
      },
    });

    res.json(updated);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not update report status." });
  }
});

module.exports = router;
