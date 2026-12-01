const crypto = require("crypto");
const mongoose = require("mongoose");
const Report = require("../models/Report");
const Order = require("../models/Order");
const {
  parseReturnStatus,
  canTransitionOrderStatus,
  registerSubmission,
  cleanText,
} = require("../utils/sanitize");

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

function generateReportNumber() {
  const year = new Date().getFullYear();
  const randomSuffix = crypto.randomInt(1000, 9999);
  return `REP-${year}-${randomSuffix}`;
}

async function listReports() {
  checkDatabase();
  const reports = await Report.find().sort({ createdAt: -1 }).lean();
  return reports;
}

async function createReport(data) {
  checkDatabase();

  const {
    customerName,
    customerEmail,
    customerPhone,
    category,
    message,
    relatedOrderId,
    submissionKey,
  } = data || {};
  let reportNumber = generateReportNumber();

  let attempts = 0;
  while (attempts < 5) {
    try {
      reportNumber = generateReportNumber();
      const report = await Report.create({
        reportNumber,
        customerName,
        customerEmail,
        customerPhone,
        category,
        message,
        relatedOrderId: relatedOrderId || "",
        status: "pending",
        adminNotes: "",
      });
      registerSubmission(
        submissionKey ||
          `report:${customerEmail || customerPhone || customerName}:${(message || "").slice(0, 30)}`
      );
      return report.toObject();
    } catch (err) {
      if (err.code === 11000 && attempts < 4) {
        attempts++;
        continue;
      }
      throw fail(500, "Could not submit report at this time.");
    }
  }
}

async function updateReportStatus(id, status, adminNotes = "") {
  checkDatabase();

  if (!["pending", "in-review", "resolved"].includes(status)) {
    throw fail(400, "Invalid report status. Allowed: pending, in-review, resolved.");
  }

  if (!mongoose.isValidObjectId(id)) {
    throw fail(400, "Invalid report ID.");
  }

  const report = await Report.findById(id);
  if (!report) {
    throw fail(404, "Report not found.");
  }

  report.status = status;
  if (typeof adminNotes === "string") {
    report.adminNotes = adminNotes.trim().slice(0, 500);
  }

  await report.save();
  return report.toObject();
}

async function listReturns() {
  checkDatabase();
  const orders = await Order.find({ returnStatus: { $ne: "none" } }).sort({ updatedAt: -1 }).lean();
  return orders;
}

async function updateReturnStatus(orderId, { status, returnStatus, returnReason = "" } = {}) {
  checkDatabase();

  if (!mongoose.isValidObjectId(orderId)) {
    throw fail(400, "Invalid order ID.");
  }

  const validation = parseReturnStatus({ status, returnStatus, returnReason });
  if (validation.error) {
    throw fail(400, validation.error);
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw fail(404, "Order not found.");
  }

  const {
    status: nextStatus,
    returnStatus: nextReturnStatus,
    returnReason: sanitizedReason,
  } = validation.value;

  if (nextReturnStatus) {
    order.returnStatus = nextReturnStatus;
  }
  if (sanitizedReason) {
    order.returnReason = cleanText(sanitizedReason, 400);
  }
  if (nextStatus) {
    if (!canTransitionOrderStatus(order.status, nextStatus)) {
      throw fail(400, `Illegal status transition from "${order.status}" to "${nextStatus}".`);
    }
    order.status = nextStatus;
  } else if (nextReturnStatus === "approved" || nextReturnStatus === "refunded") {
    if (canTransitionOrderStatus(order.status, "returned")) {
      order.status = "returned";
    }
  }

  await order.save();
  return order.toObject();
}

module.exports = {
  generateReportNumber,
  listReports,
  createReport,
  updateReportStatus,
  listReturns,
  updateReturnStatus,
};
