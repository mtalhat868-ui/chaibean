import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  CheckCircle,
  MessageSquare,
  Send,
  AlertCircle,
  X,
  Download,
} from "lucide-react";
import { getOrders, updateOrderStatus, sendCustomerMessage, updateReturnStatus } from "./api";
import { useAdminCachedQuery, useAdminData } from "./adminDataHooks";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import StatusTimeline from "../components/ui/StatusTimeline";

const STATUS_TABS = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  const dataCtx = useAdminData();
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 25;

  const cacheKey = `orders:${activeTab}:${search.trim()}:${page}`;
  const {
    data: ordersData,
    loading,
    refreshing,
    error,
    refetch,
  } = useAdminCachedQuery(cacheKey, () => getOrders(activeTab, search, page, limit));

  const orders = ordersData?.orders || [];
  const total = typeof ordersData?.total === "number" ? ordersData.total : orders.length;

  // Modals
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [messagingOrder, setMessagingOrder] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageError, setMessageError] = useState("");
  const [orderToReject, setOrderToReject] = useState(null);
  const [rejecting, setRejecting] = useState(false);
  const [busyId, setBusyId] = useState("");

  function loadOrders() {
    refetch({ silent: true }).catch(() => {});
  }

  async function handleStatusChange(orderId, newStatus) {
    setBusyId(orderId);
    try {
      const updated = await updateOrderStatus(orderId, newStatus);
      showToast(`Order status updated to "${newStatus}".`, "success");
      dataCtx?.invalidateCache("orders");
      dataCtx?.invalidateCache("takeaway");
      dataCtx?.invalidateCache("overview");
      loadOrders();
      if (selectedOrder && selectedOrder._id === orderId) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      showToast(err.message || "Failed to update order status.", "error");
    } finally {
      setBusyId("");
    }
  }

  async function confirmRejectOrder() {
    if (!orderToReject) return;
    setRejecting(true);
    try {
      const updated = await updateOrderStatus(orderToReject._id, "rejected", {
        adminMessage: `Order ${orderToReject.orderNumber} was rejected by the café. Please contact us if you have any questions.`,
      });
      showToast(`Order ${orderToReject.orderNumber} rejected.`, "success");
      dataCtx?.invalidateCache("orders");
      dataCtx?.invalidateCache("takeaway");
      dataCtx?.invalidateCache("overview");
      setOrderToReject(null);
      loadOrders();
      if (selectedOrder && selectedOrder._id === orderToReject._id) {
        setSelectedOrder(updated);
      }
    } catch (err) {
      showToast(err.message || "Failed to reject order.", "error");
    } finally {
      setRejecting(false);
    }
  }

  function handleExportCsv() {
    const columns = [
      { key: "orderNumber", label: "Order Number" },
      { key: "customerName", label: "Customer Name" },
      { key: "customerPhone", label: "Customer Phone" },
      { key: "tableNumber", label: "Table / Mode" },
      {
        key: (o) => (o.items || []).map((i) => `${i.quantity}x ${i.name}`).join("; "),
        label: "Items",
      },
      { key: "totalAmount", label: "Total Amount (Rs)" },
      { key: "status", label: "Status" },
      {
        key: (o) => (o.createdAt ? new Date(o.createdAt).toLocaleString() : ""),
        label: "Created At",
      },
    ];
    exportToCsv("chaibean_orders", filteredOrders, columns);
  }

  function openMessagingModal(order) {
    setMessagingOrder(order);
    setMessageText(
      `Your order ${order.orderNumber} has been confirmed! Thank you for choosing ChaiBean. We truly appreciate your order and look forward to serving you.`
    );
    setMessageSuccess(false);
    setMessageError("");
  }

  async function handleRequestReturn(order) {
    setBusyId(order._id);
    try {
      const updated = await updateReturnStatus(order._id, {
        returnStatus: "requested",
        returnReason: "Return requested from order drawer",
      });
      dataCtx?.invalidateCache("orders");
      loadOrders();
      setSelectedOrder(updated);
      showToast(`Return requested for ${order.orderNumber}`);
    } catch (err) {
      showToast(err.message || "Could not request return.", "error");
    } finally {
      setBusyId("");
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!messageText.trim()) return;

    setSendingMessage(true);
    setMessageError("");
    setMessageSuccess(false);

    try {
      const res = await sendCustomerMessage(messagingOrder._id, messageText.trim());
      setMessageSuccess(true);
      dataCtx?.invalidateCache("orders");
      loadOrders();
      if (selectedOrder && selectedOrder._id === messagingOrder._id) {
        setSelectedOrder(res.order);
      }
      setTimeout(() => {
        setMessagingOrder(null);
        setMessageSuccess(false);
      }, 1800);
    } catch (err) {
      setMessageError(err.message || "Message delivery failed on backend.");
    } finally {
      setSendingMessage(false);
    }
  }

  const filteredOrders = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(q);
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-700/15 text-[#c4956a] animate-pulse">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <p className="font-display text-xl font-bold">Synchronizing Orders Stream…</p>
        <p className="text-xs opacity-60">Checking counter, takeaway, and table orders</p>
      </div>
    );
  }

  if (error && !orders.length) {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-red-950/20 p-8 text-center backdrop-blur-xl">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h3 className="mt-3 font-display text-xl font-bold text-red-300">Order System Error</h3>
        <p className="mt-2 text-xs opacity-75">{error}</p>
        <button
          type="button"
          onClick={loadOrders}
          className="mt-5 rounded-full bg-linear-to-r from-amber-800 to-amber-950 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Order Stream & Customer Communications
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Orders Management
          </h1>
          <p className="mt-1 text-xs opacity-65 leading-relaxed">
            Monitor real-time café orders, confirm tickets, reject cancellations, and record verified internal notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            aria-label="Export orders to CSV"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-[#16100b]/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm"
            title="Export orders to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadOrders}
            disabled={refreshing}
            aria-label="Refresh orders"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-[#16100b]/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-700 dark:text-[#c4956a]" : ""}`} />
            <span>{refreshing ? "Updating…" : "Refresh Orders"}</span>
          </button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 backdrop-blur-xl shadow-sm">
        <div className="relative lg:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-1.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-0">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[44px] sm:min-h-0 shrink-0 snap-start whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.key
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                    : "text-stone-700 dark:text-[#ede8df]/85 hover:bg-black/5 dark:hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-[#16100b]/95 to-transparent sm:hidden" />
        </div>

        <div className="relative lg:max-w-xs w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 opacity-50" />
          <input
            type="text"
            placeholder="Search order #, customer, phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search orders"
            className="min-h-[48px] sm:min-h-0 w-full rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-white/5 py-2 sm:py-1.5 pl-10 sm:pl-9 pr-3 text-base sm:text-xs outline-none focus:border-amber-700 dark:focus:border-[#c4956a]"
          />
        </div>
      </div>

      {/* Orders Table */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-stone-700 dark:text-[#ede8df]/80 text-sm sm:text-xs">
            <ShoppingBag className="mx-auto h-8 w-8 text-amber-700 dark:text-[#c4956a] mb-2" />
            <p className="font-semibold">No orders found under {activeTab} status.</p>
            <p className="mt-1 text-xs opacity-75">New floor orders will appear here automatically.</p>
          </div>
        ) : (
          <>
          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filteredOrders.map((ord) => {
              const allowed = Array.isArray(ord.allowedNext) ? ord.allowedNext : [];
              return (
                <div
                  key={ord._id}
                  className="rounded-2xl border border-black/5 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.03] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-amber-800 dark:text-[#c4956a]">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                        ord.status === "completed"
                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                          : ord.status === "confirmed"
                          ? "bg-blue-500/20 text-blue-600 dark:text-blue-400"
                          : ord.status === "pending"
                          ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                          : "bg-red-500/20 text-red-500"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {ord.status}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold truncate">{ord.customerName}</p>
                      <p className="text-xs opacity-60 font-mono">{ord.customerPhone}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1 text-xs font-medium">
                      {ord.tableNumber}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="opacity-70">
                      {new Date(ord.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                      Rs {ord.totalAmount}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-black/5 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(ord)}
                      className="rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openMessagingModal(ord)}
                      className="rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-500/20"
                    >
                      <MessageSquare className="h-3 w-3 inline mr-1" />
                      Note
                    </button>
                    {allowed.includes("confirmed") && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(ord._id, "confirmed")}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                      >
                        Confirm
                      </button>
                    )}
                    {allowed.includes("ready") && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(ord._id, "ready")}
                        className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-bold text-sky-600 dark:text-sky-400 hover:bg-sky-500/20"
                      >
                        Mark Ready
                      </button>
                    )}
                    {allowed.includes("completed") && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(ord._id, "completed")}
                        className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                      >
                        Complete
                      </button>
                    )}
                    {allowed.includes("rejected") && (
                      <button
                        type="button"
                        onClick={() => setOrderToReject(ord)}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-500 hover:bg-red-500/20"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-black/5 dark:border-white/10 text-xs font-bold uppercase tracking-wider opacity-60">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer Details</th>
                  <th className="py-3 px-4">Table / Counter</th>
                  <th className="py-3 px-4">Order Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {filteredOrders.map((ord) => (
                  <tr
                    key={ord._id}
                    className="transition hover:bg-black/2 dark:hover:bg-white/2"
                  >
                    <td className="py-4 px-4 font-mono font-bold text-amber-800 dark:text-[#c4956a]">
                      {ord.orderNumber}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold">{ord.customerName}</p>
                      <p className="text-xs opacity-60">{ord.customerPhone}</p>
                    </td>
                    <td className="py-4 px-4 opacity-85">
                      <span className="rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1 font-medium">
                        {ord.tableNumber}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      Rs {ord.totalAmount}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          ord.status === "completed"
                            ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                            : ord.status === "confirmed"
                            ? "bg-blue-500/20 text-blue-600 dark:text-blue-400"
                            : ord.status === "pending"
                            ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                            : "bg-red-500/20 text-red-500"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 opacity-70">
                      {new Date(ord.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {/* View Details */}
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="rounded-lg border border-black/10 dark:border-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                          title="View complete details"
                        >
                          Details
                        </button>

                        {/* Internal Note Button */}
                        <button
                          type="button"
                          onClick={() => openMessagingModal(ord)}
                          className="rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 text-xs font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-500/20"
                          title="Record internal note for order"
                        >
                          <MessageSquare className="h-3 w-3 inline mr-1" />
                          Note
                        </button>

                        {/* State-aware Status Change Buttons */}
                        {(() => {
                          const allowed = Array.isArray(ord.allowedNext) ? ord.allowedNext : [];
                          return (
                            <>
                              {allowed.includes("confirmed") && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ord._id, "confirmed")}
                                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                                >
                                  Confirm
                                </button>
                              )}
                              {allowed.includes("ready") && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ord._id, "ready")}
                                  className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-600 dark:text-sky-400 hover:bg-sky-500/20"
                                >
                                  Mark Ready
                                </button>
                              )}
                              {allowed.includes("completed") && (
                                <button
                                  type="button"
                                  onClick={() => handleStatusChange(ord._id, "completed")}
                                  className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                                >
                                  Complete
                                </button>
                              )}
                              {allowed.includes("rejected") && (
                                <button
                                  type="button"
                                  onClick={() => setOrderToReject(ord)}
                                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-500 hover:bg-red-500/20"
                                >
                                  Reject
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        {/* Server Pagination Controls (M8) */}
        {!loading && total > limit && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 dark:border-white/10 px-5 py-3 text-xs">
            <span className="opacity-70">
              Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} orders
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-black/10 dark:border-white/10 px-3 py-1.5 font-semibold hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="font-bold">
                Page {page} of {Math.max(1, Math.ceil(total / limit))}
              </span>
              <button
                type="button"
                disabled={page * limit >= total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-black/10 dark:border-white/10 px-3 py-1.5 font-semibold hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {/* COMPLETE ORDER DETAILS MODAL */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg rounded-3xl border border-amber-900/15 dark:border-white/10 bg-white dark:bg-[#16100b] p-6 sm:p-8 shadow-2xl backdrop-blur-2xl max-h-[85vh] overflow-y-auto text-xs"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-500">
                    Order Ticket
                  </span>
                  <h3 className="font-display text-2xl font-bold">{selectedOrder.orderNumber}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4">
                <StatusTimeline status={selectedOrder.status} mode="order" />
              </div>

              {/* Customer info */}
              <div className="mt-4 rounded-2xl border border-black/5 dark:border-white/5 p-4 space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="opacity-60 shrink-0">Customer:</span>
                  <span className="font-bold text-right truncate">{selectedOrder.customerName}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="opacity-60 shrink-0">Phone:</span>
                  <span className="font-bold text-right">{selectedOrder.customerPhone}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="opacity-60 shrink-0">Table / Counter:</span>
                  <span className="font-bold text-right">{selectedOrder.tableNumber}</span>
                </div>
                {selectedOrder.notes && (
                  <div className="flex justify-between gap-3">
                    <span className="opacity-60 shrink-0">Notes:</span>
                    <span className="font-medium italic text-right break-words">"{selectedOrder.notes}"</span>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="mt-5">
                <h4 className="font-bold mb-2">Ordered Items</h4>
                <div className="divide-y divide-black/5 dark:divide-white/5 border border-black/5 dark:border-white/5 rounded-2xl overflow-hidden">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between p-3">
                      <div>
                        <span className="font-bold">
                          {item.quantity}x {item.name}
                        </span>
                        <p className="text-xs opacity-60">{item.category}</p>
                      </div>
                      <span className="font-bold">Rs {item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial summary */}
              <div className="mt-4 space-y-1.5 p-3 rounded-2xl border border-black/5 dark:border-white/5 text-right">
                <div className="flex justify-between">
                  <span className="opacity-60">Subtotal:</span>
                  <span>Rs {selectedOrder.subtotal}</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-red-500 font-medium">
                    <span>Discount Applied:</span>
                    <span>-Rs {selectedOrder.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-emerald-500 pt-2 border-t border-black/5 dark:border-white/5">
                  <span>Grand Total:</span>
                  <span>Rs {selectedOrder.totalAmount}</span>
                </div>
              </div>

              {/* Return Request Action */}
              {selectedOrder.status === "completed" &&
                (!selectedOrder.returnStatus || selectedOrder.returnStatus === "none") && (
                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={busyId === selectedOrder._id}
                      onClick={() => handleRequestReturn(selectedOrder)}
                      className="w-full rounded-xl border border-amber-500/30 bg-amber-500/10 py-2.5 text-xs font-bold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition disabled:opacity-50"
                    >
                      Mark Return Requested
                    </button>
                  </div>
                )}

              {/* Messages & Notes Sent Log */}
              {selectedOrder.messagesSent?.length > 0 && (
                <div className="mt-5">
                  <h4 className="font-bold mb-2">Internal Notes Log</h4>
                  <div className="space-y-2">
                    {selectedOrder.messagesSent.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-3"
                      >
                        <p className="font-medium">{m.message}</p>
                        <p className="mt-1 text-xs opacity-60">
                          Recorded by {m.sender} at {new Date(m.sentAt).toLocaleTimeString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* INTERNAL NOTE MODAL */}
      <AnimatePresence>
        {messagingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !sendingMessage && setMessagingOrder(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md max-h-[85vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-teal-500/30 bg-white dark:bg-[#17100b] p-5 sm:p-8 shadow-2xl backdrop-blur-2xl text-xs"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-500/20 text-teal-500">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold">Add Internal Note</h3>
                    <p className="text-xs opacity-60">Order #{messagingOrder.orderNumber}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={sendingMessage}
                  onClick={() => setMessagingOrder(null)}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSendMessage} className="mt-4 space-y-4">
                <div className="rounded-xl border border-black/5 dark:border-white/5 p-3">
                  <span className="opacity-60 block">Order Reference:</span>
                  <span className="font-bold text-sm">
                    {messagingOrder.orderNumber} · {messagingOrder.customerName} ({messagingOrder.customerPhone})
                  </span>
                </div>

                <div>
                  <label className="block font-bold mb-1 opacity-80">Note Content</label>
                  <textarea
                    rows={4}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Enter internal note for this order…"
                    className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 p-3 outline-none focus:border-teal-500 leading-relaxed"
                  />
                </div>

                {messageError && (
                  <p className="rounded-xl border border-red-500/30 bg-red-950/20 p-2 text-red-400 font-medium">
                    {messageError}
                  </p>
                )}

                {messageSuccess && (
                  <p className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-2 text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4" />
                    Internal note saved successfully!
                  </p>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={sendingMessage}
                    onClick={() => setMessagingOrder(null)}
                    className="flex-1 rounded-full border border-black/10 dark:border-white/10 py-2.5 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMessage || !messageText.trim()}
                    className="flex-1 rounded-full bg-linear-to-r from-teal-600 to-emerald-600 text-white py-2.5 font-bold shadow-lg hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{sendingMessage ? "Saving…" : "Save Note"}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Confirm Reject Dialog */}
      <ConfirmDialog
        isOpen={Boolean(orderToReject)}
        onClose={() => setOrderToReject(null)}
        onConfirm={confirmRejectOrder}
        title="Reject Order"
        message={`Are you sure you want to reject order ${orderToReject?.orderNumber}? This will mark the order as rejected and stop kitchen preparation.`}
        confirmLabel="Reject Order"
        variant="danger"
        isLoading={rejecting}
      />
    </div>
  );
}
