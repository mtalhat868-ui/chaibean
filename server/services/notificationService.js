const mongoose = require("mongoose");
const AdminNotification = require("../models/AdminNotification");

const sseClients = new Set();

function addSseClient(res) {
  sseClients.add(res);
}

function removeSseClient(res) {
  sseClients.delete(res);
}

function broadcastEvent(eventName, payload) {
  const data = JSON.stringify(payload);
  for (const res of sseClients) {
    try {
      res.write(`event: ${eventName}\ndata: ${data}\n\n`);
      if (typeof res.flush === "function") res.flush();
    } catch {
      sseClients.delete(res);
    }
  }
}

async function emitNotification({ kind, title, customerName, reference, targetId = "", summary = "" }) {
  const eventKey = `${kind}:${reference}`;
  const docPayload = {
    eventKey,
    kind,
    title: String(title || "New Activity").slice(0, 140),
    customerName: String(customerName || "Guest").slice(0, 120),
    reference: String(reference || "").slice(0, 60),
    targetId: String(targetId || "").slice(0, 60),
    summary: String(summary || "").slice(0, 240),
    read: false,
    createdAt: new Date().toISOString(),
  };

  let saved = docPayload;
  if (mongoose.connection.readyState === 1) {
    try {
      const doc = await AdminNotification.findOneAndUpdate(
        { eventKey },
        { $setOnInsert: docPayload },
        { upsert: true, new: true }
      ).lean();
      if (doc) {
        saved = {
          _id: String(doc._id),
          ...doc,
          createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : docPayload.createdAt,
        };
      }
    } catch (err) {
      console.warn("AdminNotification save notice:", err.message);
    }
  }

  broadcastEvent("notification", saved);
  return saved;
}

async function listNotifications(limit = 30) {
  if (mongoose.connection.readyState !== 1) {
    return { notifications: [], unreadCount: 0 };
  }
  const safeLimit = Math.min(Math.max(1, Number(limit) || 30), 100);
  const [notifications, unreadCount] = await Promise.all([
    AdminNotification.find().sort({ createdAt: -1 }).limit(safeLimit).lean(),
    AdminNotification.countDocuments({ read: false }),
  ]);

  return {
    notifications: notifications.map((n) => ({
      ...n,
      _id: String(n._id),
      createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : new Date().toISOString(),
    })),
    unreadCount,
  };
}

async function markNotificationRead(id) {
  if (mongoose.connection.readyState !== 1 || !mongoose.isValidObjectId(id)) {
    return null;
  }
  const updated = await AdminNotification.findByIdAndUpdate(
    id,
    { $set: { read: true, readAt: new Date() } },
    { new: true }
  ).lean();
  if (updated) {
    broadcastEvent("notification_read", { id: String(updated._id) });
  }
  return updated;
}

async function markAllNotificationsRead() {
  if (mongoose.connection.readyState !== 1) return { modifiedCount: 0 };
  const result = await AdminNotification.updateMany(
    { read: false },
    { $set: { read: true, readAt: new Date() } }
  );
  broadcastEvent("notifications_all_read", {});
  return { modifiedCount: result.modifiedCount || 0 };
}

module.exports = {
  addSseClient,
  removeSseClient,
  broadcastEvent,
  emitNotification,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
