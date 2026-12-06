const mongoose = require("mongoose");
const Order = require("../models/Order");
const Booking = require("../models/Booking");
const MenuItem = require("../models/MenuItem");
const Report = require("../models/Report");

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

/**
 * Requirement 7: Escape user input before new RegExp to prevent ReDoS and regex crashes.
 */
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function searchAll(query) {
  checkDatabase();

  if (!query || typeof query !== "string" || !query.trim()) {
    return { products: [], orders: [], customers: [], reports: [] };
  }

  const q = query.trim().slice(0, 100);
  const safeRegex = new RegExp(escapeRegex(q), "i");

  const [products, orders, reports] = await Promise.all([
    MenuItem.find({ $or: [{ name: safeRegex }, { category: safeRegex }] }).limit(10).lean(),
    Order.find({
      $or: [
        { orderNumber: safeRegex },
        { customerName: safeRegex },
        { customerPhone: safeRegex },
      ],
    }).limit(10).lean(),
    Report.find({
      $or: [
        { reportNumber: safeRegex },
        { customerName: safeRegex },
        { message: safeRegex },
      ],
    }).limit(10).lean(),
  ]);

  return {
    products,
    orders,
    customers: [],
    reports,
  };
}

let overviewCache = null;
let overviewCacheTime = 0;
const OVERVIEW_CACHE_TTL = 30000; // 30 seconds

function invalidateOverviewCache() {
  overviewCache = null;
  overviewCacheTime = 0;
}

async function getSalesAnalytics(options = {}) {
  checkDatabase();

  const days = Math.min(3650, Math.max(7, Number.parseInt(options.days, 10) || 90));
  const now = new Date();
  const rangeStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const startOfWeekDate = new Date(now);
  startOfWeekDate.setDate(startOfWeekDate.getDate() - 7);

  const startOfMonthDate = new Date(now);
  startOfMonthDate.setDate(1);
  startOfMonthDate.setHours(0, 0, 0, 0);

  const startOfPrevMonthDate = new Date(startOfMonthDate);
  startOfPrevMonthDate.setMonth(startOfPrevMonthDate.getMonth() - 1);

  const startOfYearDate = new Date(now.getFullYear(), 0, 1);

  const baseMatch = {
    status: "completed",
    returnStatus: { $ne: "refunded" },
  };

  const [aggResult] = await Order.aggregate([
    { $match: baseMatch },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              lifetimeRevenue: { $sum: { $ifNull: ["$totalAmount", 0] } },
              totalCompletedOrders: { $sum: 1 },
              yearRevenue: {
                $sum: { $cond: [{ $gte: ["$createdAt", startOfYearDate] }, { $ifNull: ["$totalAmount", 0] }, 0] },
              },
              monthRevenue: {
                $sum: { $cond: [{ $gte: ["$createdAt", startOfMonthDate] }, { $ifNull: ["$totalAmount", 0] }, 0] },
              },
              prevMonthRevenue: {
                $sum: {
                  $cond: [
                    { $and: [{ $gte: ["$createdAt", startOfPrevMonthDate] }, { $lt: ["$createdAt", startOfMonthDate] }] },
                    { $ifNull: ["$totalAmount", 0] },
                    0,
                  ],
                },
              },
              weekRevenue: {
                $sum: { $cond: [{ $gte: ["$createdAt", startOfWeekDate] }, { $ifNull: ["$totalAmount", 0] }, 0] },
              },
              todayRevenue: {
                $sum: { $cond: [{ $gte: ["$createdAt", startOfDay] }, { $ifNull: ["$totalAmount", 0] }, 0] },
              },
            },
          },
        ],
        monthlyTrend: [
          { $match: { createdAt: { $gte: rangeStart } } },
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
              revenue: { $sum: { $ifNull: ["$totalAmount", 0] } },
              orders: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  const t = aggResult?.totals?.[0] || {};
  const lifetimeRevenue = t.lifetimeRevenue || 0;
  const yearRevenue = t.yearRevenue || 0;
  const monthRevenue = t.monthRevenue || 0;
  const prevMonthRevenue = t.prevMonthRevenue || 0;
  const weekRevenue = t.weekRevenue || 0;
  const todayRevenue = t.todayRevenue || 0;
  const totalCompletedOrders = t.totalCompletedOrders || 0;

  const momChange =
    prevMonthRevenue > 0
      ? Math.round(((monthRevenue - prevMonthRevenue) / prevMonthRevenue) * 100)
      : monthRevenue > 0
      ? 100
      : 0;

  const monthlyTrend = (aggResult?.monthlyTrend || []).map((m) => ({
    month: m._id,
    revenue: m.revenue,
    orders: m.orders,
  }));

  return {
    rangeDays: days,
    lifetimeRevenue,
    yearRevenue,
    monthRevenue,
    prevMonthRevenue,
    weekRevenue,
    todayRevenue,
    momChange,
    totalCompletedOrders,
    monthlyTrend,
  };
}

async function getCustomersData() {
  checkDatabase();

  const [orders, bookings] = await Promise.all([
    Order.find().sort({ createdAt: -1 }).limit(500).lean(),
    Booking.find().sort({ createdAt: -1 }).limit(500).lean(),
  ]);

  const customerMap = new Map();

  for (const o of orders) {
    const key = (o.customerPhone || o.customerEmail || o.customerName).trim().toLowerCase();
    if (!customerMap.has(key)) {
      customerMap.set(key, {
        id: `cust_${key.replace(/[^a-z0-9]/g, "")}`,
        name: o.customerName,
        email: o.customerEmail || "",
        phone: o.customerPhone,
        totalOrders: 0,
        totalSpent: 0,
        reservationsCount: 0,
        mostRecentDate: o.createdAt,
      });
    }

    const c = customerMap.get(key);
    c.totalOrders += 1;
    c.totalSpent += Number(o.totalAmount) || 0;
    if (new Date(o.createdAt) > new Date(c.mostRecentDate)) {
      c.mostRecentDate = o.createdAt;
    }
  }

  for (const b of bookings) {
    const key = (b.phone || b.name).trim().toLowerCase();
    if (customerMap.has(key)) {
      customerMap.get(key).reservationsCount += 1;
    } else {
      customerMap.set(key, {
        id: `cust_${key.replace(/[^a-z0-9]/g, "")}`,
        name: b.name,
        email: b.email || "",
        phone: b.phone,
        totalOrders: 0,
        totalSpent: 0,
        reservationsCount: 1,
        mostRecentDate: b.createdAt,
      });
    }
  }

  return {
    customers: Array.from(customerMap.values()),
    totalCustomers: customerMap.size,
  };
}

async function overview() {
  checkDatabase();

  const nowMs = Date.now();
  if (overviewCache && nowMs - overviewCacheTime < OVERVIEW_CACHE_TTL) {
    return overviewCache;
  }

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [orderAgg, bookingAgg] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          confirmed: { $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] } },
          ready: { $sum: { $cond: [{ $eq: ["$status", "ready"] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          cancelled: {
            $sum: { $cond: [{ $in: ["$status", ["cancelled", "rejected"]] }, 1, 0] },
          },
          activeOrdersCount: {
            $sum: { $cond: [{ $in: ["$status", ["pending", "confirmed", "ready"]] }, 1, 0] },
          },
          todaysOrdersCount: {
            $sum: { $cond: [{ $gte: ["$createdAt", startOfToday] }, 1, 0] },
          },
          totalSales: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "completed"] },
                    { $ne: ["$returnStatus", "refunded"] },
                  ],
                },
                { $ifNull: ["$totalAmount", 0] },
                0,
              ],
            },
          },
          takeawayTotal: { $sum: { $cond: [{ $eq: ["$orderType", "takeaway"] }, 1, 0] } },
          takeawayPending: {
            $sum: {
              $cond: [{ $and: [{ $eq: ["$orderType", "takeaway"] }, { $eq: ["$status", "pending"] }] }, 1, 0],
            },
          },
          takeawayConfirmed: {
            $sum: {
              $cond: [{ $and: [{ $eq: ["$orderType", "takeaway"] }, { $eq: ["$status", "confirmed"] }] }, 1, 0],
            },
          },
          takeawayRejected: {
            $sum: {
              $cond: [{ $and: [{ $eq: ["$orderType", "takeaway"] }, { $eq: ["$status", "rejected"] }] }, 1, 0],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          confirmed: { $sum: { $cond: [{ $eq: ["$status", "confirmed"] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
        },
      },
    ]),
  ]);

  const o = orderAgg?.[0] || {};
  const b = bookingAgg?.[0] || {};

  const isConnected = mongoose.connection.readyState === 1;
  const result = {
    dbConnected: isConnected,
    database: {
      connected: isConnected,
      state: isConnected ? "connected" : "disconnected",
    },
    activeOrdersCount: o.activeOrdersCount || 0,
    todaysOrdersCount: o.todaysOrdersCount || 0,
    pendingBookingsCount: b.pending || 0,
    totalSales: o.totalSales || 0,
    orders: {
      total: o.total || 0,
      pending: o.pending || 0,
      confirmed: o.confirmed || 0,
      ready: o.ready || 0,
      completed: o.completed || 0,
      cancelled: o.cancelled || 0,
    },
    reservations: {
      total: b.total || 0,
      pending: b.pending || 0,
      confirmed: b.confirmed || 0,
      rejected: b.rejected || 0,
    },
    takeaway: {
      total: o.takeawayTotal || 0,
      pending: o.takeawayPending || 0,
      confirmed: o.takeawayConfirmed || 0,
      rejected: o.takeawayRejected || 0,
    },
  };

  overviewCache = result;
  overviewCacheTime = nowMs;
  return result;
}

module.exports = {
  escapeRegex,
  searchAll,
  getSalesAnalytics,
  getCustomersData,
  overview,
  invalidateOverviewCache,
};
