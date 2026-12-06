const express = require("express");
const {
  addSseClient,
  removeSseClient,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} = require("../services/notificationService");

const router = express.Router();

// GET /api/admin/notifications
router.get("/", async (req, res) => {
  try {
    const limit = parseInt(req.query?.limit, 10) || 30;
    const data = await listNotifications(limit);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message || "Could not load notifications." });
  }
});

// GET /api/admin/notifications/stream (Server-Sent Events for real-time updates)
router.get("/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, timestamp: new Date().toISOString() })}\n\n`);
  addSseClient(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
      if (typeof res.flush === "function") res.flush();
    } catch {
      clearInterval(heartbeat);
      removeSseClient(res);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    removeSseClient(res);
  });
});

// PATCH /api/admin/notifications/:id/read
router.patch("/:id/read", async (req, res) => {
  try {
    const updated = await markNotificationRead(req.params.id);
    if (!updated) {
      return res.status(404).json({ message: "Notification not found." });
    }
    res.json({ success: true, notification: updated });
  } catch (err) {
    res.status(400).json({ message: err.message || "Could not mark notification as read." });
  }
});

// POST /api/admin/notifications/read-all
router.post("/read-all", async (req, res) => {
  try {
    const result = await markAllNotificationsRead();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ message: err.message || "Could not mark notifications as read." });
  }
});

module.exports = router;
