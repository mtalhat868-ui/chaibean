/**
 * Unified Café Data Service (Barrel Export)
 * Modularized per Requirement 11:
 * - Menu: ./menuService
 * - Orders: ./orderService
 * - Bookings: ./bookingService
 * - Discounts: ./discountService
 * - Reports & Returns: ./reportService
 * - Analytics & Telemetry: ./analyticsService
 */

const {
  invalidateMenuCache,
  listPublicMenu,
  listAdminMenu,
  createMenuItem,
  updateMenuItem,
  toggleProductAvailability,
  deleteMenuItem,
} = require("./menuService");

const {
  getEffectiveDiscountsMap,
  listDiscounts,
  createDiscount,
  updateDiscount,
  revokeDiscount,
} = require("./discountService");

const {
  generateOrderNumber,
  listOrders,
  countOrders,
  getOrderById,
  getPublicOrderByNumber,
  lookupPublicOrder,
  cancelPublicOrder,
  createPublicOrder,
  updateOrderStatus,
  sendCustomerMessage,
} = require("./orderService");

const {
  parseCafeDateTimeToUtc,
  createBooking,
  listBookings,
  updateBookingStatus,
  deleteBooking,
  lookupBooking,
  cancelPublicBooking,
} = require("./bookingService");

const {
  generateReportNumber,
  listReports,
  createReport,
  updateReportStatus,
  listReturns,
  updateReturnStatus,
} = require("./reportService");

const {
  escapeRegex,
  searchAll,
  getSalesAnalytics,
  getCustomersData,
  overview,
} = require("./analyticsService");

module.exports = {
  // Menu
  invalidateMenuCache,
  listPublicMenu,
  listAdminMenu,
  createMenuItem,
  updateMenuItem,
  toggleProductAvailability,
  deleteMenuItem,

  // Discounts
  getEffectiveDiscountsMap,
  listDiscounts,
  createDiscount: (data) => createDiscount(data, invalidateMenuCache),
  updateDiscount: (id, patch) => updateDiscount(id, patch, invalidateMenuCache),
  revokeDiscount: (id) => revokeDiscount(id, invalidateMenuCache),

  // Orders
  generateOrderNumber,
  listOrders,
  countOrders,
  getOrderById,
  getPublicOrderByNumber,
  lookupPublicOrder,
  cancelPublicOrder,
  createPublicOrder,
  updateOrderStatus,
  sendCustomerMessage,

  // Bookings
  parseCafeDateTimeToUtc,
  createBooking,
  listBookings,
  updateBookingStatus,
  deleteBooking,
  lookupBooking,
  cancelPublicBooking,

  // Reports & Returns
  generateReportNumber,
  listReports,
  createReport,
  updateReportStatus,
  listReturns,
  updateReturnStatus,

  // Analytics & Search
  escapeRegex,
  searchAll,
  getSalesAnalytics,
  getCustomersData,
  overview,
};
