import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  Eye,
  Download,
  Calendar,
} from "lucide-react";
import { adminFetch } from "./api";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import Modal from "../components/ui/Modal";
import StatusTimeline from "../components/ui/StatusTimeline";

const STATUS_FILTERS = ["all", "pending", "confirmed", "ready", "completed", "rejected"];

export default function TakeawayPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [busyId, setBusyId] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showActionModal, setShowActionModal] = useState(null); // null | { id, action }
  const [adminMessageInput, setAdminMessageInput] = useState("");

  const fetchOrders = useCallback(() => {
    return adminFetch("/api/admin/orders/takeaway")
      .then((data) => {
        setOrders(data.orders || []);
      })
      .catch((err) => {
        if (err.status === 401) {
          navigate("/admin/login", { replace: true });
        } else {
          showToast(err.message || "Failed to load takeaway orders.", "error");
        }
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  function openActionModal(id, action) {
    setShowActionModal({ id, action });
    setAdminMessageInput(
      action === "confirmed"
        ? "Great news! Your takeaway order has been CONFIRMED and is being prepared. Please collect your order at the scheduled pickup time. Thank you!"
        : "Unfortunately, your takeaway order has been REJECTED. We apologize for the inconvenience. Please contact us or place another order."
    );
  }

  async function updateStatus(id, newStatus, adminMessage = "") {
    setBusyId(id);
    try {
      await adminFetch(`/api/admin/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus, adminMessage }),
      });
      setOrders((prev) =>
        prev.map((o) =>
          o._id === id
            ? { ...o, status: newStatus, adminMessage: adminMessage || o.adminMessage }
            : o
        )
      );
      if (selectedOrder?._id === id) {
        setSelectedOrder((prev) => ({
          ...prev,
          status: newStatus,
          adminMessage: adminMessage || prev.adminMessage,
        }));
      }
      showToast(
        `Takeaway order ${newStatus === "confirmed" ? "confirmed" : newStatus === "rejected" ? "rejected" : "updated"} successfully.`,
        "success"
      );
      setShowActionModal(null);
      setAdminMessageInput("");
      await fetchOrders();
    } catch (err) {
      if (err.status === 401) navigate("/admin/login", { replace: true });
      else showToast(err.message || "Failed to update order status.", "error");
    } finally {
      setBusyId("");
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = filter === "all" || o.status === filter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        o.orderNumber?.toLowerCase().includes(q) ||
        o.customerName?.toLowerCase().includes(q) ||
        o.customerPhone?.includes(q) ||
        o.customerEmail?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, filter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      confirmed: orders.filter((o) => o.status === "confirmed").length,
      ready: orders.filter((o) => o.status === "ready").length,
      completed: orders.filter((o) => o.status === "completed").length,
      rejected: orders.filter((o) => o.status === "rejected").length,
    }),
    [orders]
  );

  function handleExportCsv() {
    const columns = [
      { key: "orderNumber", label: "Order Reference" },
      { key: "customerName", label: "Customer Name" },
      { key: "customerPhone", label: "Phone" },
      { key: "customerEmail", label: "Email" },
      {
        key: (o) => (o.items || []).map((i) => `${i.name} (x${i.quantity})`).join("; "),
        label: "Ordered Items",
      },
      { key: "totalAmount", label: "Total Amount (Rs)" },
      { key: "pickupDate", label: "Pickup Date" },
      { key: "pickupTime", label: "Pickup Time" },
      { key: "status", label: "Status" },
      { key: "notes", label: "Special Instructions" },
      { key: "adminMessage", label: "Admin Message" },
      {
        key: (o) => (o.createdAt ? new Date(o.createdAt).toLocaleString() : ""),
        label: "Order Created At",
      },
    ];
    exportToCsv("chaibean_takeaway_orders", filteredOrders, columns);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a]">
          <ShoppingBag className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base font-semibold text-stone-900 dark:text-[#f5f0e8]">
          Loading Takeaway Orders…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-700 dark:bg-[#c4956a]" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Takeaway Management
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Takeaway Orders
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65 leading-relaxed">
            Manage customer pickup orders, confirm prep schedules, and dispatch status messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredOrders.length === 0}
            className="flex min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Export takeaway orders to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={fetchOrders}
            aria-label="Reload takeaway orders"
            className="flex min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Reload orders"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 backdrop-blur-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const isActive = filter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs capitalize transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                  isActive
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                    : "font-semibold text-stone-600 dark:text-[#ede8df]/70 hover:bg-amber-900/5 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
                }`}
              >
                <span>{st}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white dark:bg-black/20 dark:text-[#0d0906]"
                      : "bg-amber-900/10 text-stone-700 dark:bg-white/10 dark:text-[#ede8df]/80"
                  }`}
                >
                  {counts[st] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-[#ede8df]/60" />
          <input
            type="text"
            placeholder="Search order ref, customer, phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search takeaway orders"
            className="w-full rounded-full border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] py-2 pl-9 pr-4 text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none transition focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          />
        </div>
      </div>

      {/* Orders Table */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 py-16 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-10 w-10 text-amber-700/60 dark:text-[#c4956a]/60" />
          <h3 className="mt-3 font-display text-lg font-semibold text-stone-900 dark:text-[#fcf9f5]">
            No Takeaway Orders Found
          </h3>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65">
            {searchQuery
              ? `No takeaway orders match "${searchQuery}".`
              : "No takeaway orders are currently listed under this filter."}
          </p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-amber-900/10 dark:border-white/10 bg-amber-900/5 dark:bg-black/20 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-[#ede8df]/60">
                  <th className="py-3.5 px-5">Order Reference</th>
                  <th className="py-3.5 px-4">Customer Details</th>
                  <th className="py-3.5 px-4">Ordered Items</th>
                  <th className="py-3.5 px-4">Total Amount</th>
                  <th className="py-3.5 px-4">Pickup Schedule</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/5 dark:divide-white/5">
                {filteredOrders.map((o) => (
                  <tr
                    key={o._id}
                    className="transition hover:bg-amber-900/5 dark:hover:bg-white/5"
                  >
                    <td className="py-4 px-5 font-mono text-xs font-bold text-amber-800 dark:text-[#c4956a]">
                      {o.orderNumber}
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                        {o.customerName}
                      </div>
                      <div className="text-[11px] text-stone-600 dark:text-[#ede8df]/65">
                        <a href={`tel:${o.customerPhone}`} className="hover:underline">
                          {o.customerPhone}
                        </a>
                        {o.customerEmail && ` · ${o.customerEmail}`}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-stone-700 dark:text-[#ede8df]/80 max-w-[200px]">
                      <div className="truncate font-medium">
                        {(o.items || []).map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                      </div>
                      <span className="text-[11px] text-stone-500 dark:text-[#ede8df]/60">
                        {(o.items || []).length} unique item{(o.items || []).length === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-bold text-emerald-700 dark:text-emerald-400">
                      Rs {o.totalAmount}
                    </td>
                    <td className="py-4 px-4 text-stone-700 dark:text-[#ede8df]/75">
                      {o.pickupDate ? (
                        <div className="flex items-center gap-1.5 font-medium text-stone-900 dark:text-[#fcf9f5]">
                          <Calendar className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
                          <span>{o.pickupDate}</span>
                          {o.pickupTime && (
                            <span className="text-amber-800 dark:text-[#c4956a]">
                              at {o.pickupTime}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-stone-400 dark:text-[#ede8df]/60">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          o.status === "confirmed"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : o.status === "rejected"
                            ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {o.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          aria-label={`View details for ${o.orderNumber}`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-black/10 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-1.5 text-stone-600 dark:text-[#ede8df]/75 hover:bg-stone-100 dark:hover:bg-white/10 hover:text-stone-900 dark:hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          title="View Order Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {(() => {
                          const allowed = Array.isArray(o.allowedNext) ? o.allowedNext : [];
                          return (
                            <>
                              {allowed.includes("confirmed") && (
                                <button
                                  type="button"
                                  disabled={busyId === o._id}
                                  onClick={() => openActionModal(o._id, "confirmed")}
                                  className="min-h-[36px] rounded-lg border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                                >
                                  Confirm
                                </button>
                              )}
                              {allowed.includes("ready") && (
                                <button
                                  type="button"
                                  disabled={busyId === o._id}
                                  onClick={() => openActionModal(o._id, "ready")}
                                  className="min-h-[36px] rounded-lg border border-sky-600/30 bg-sky-50 dark:bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                                >
                                  Mark Ready
                                </button>
                              )}
                              {allowed.includes("completed") && (
                                <button
                                  type="button"
                                  disabled={busyId === o._id}
                                  onClick={() => openActionModal(o._id, "completed")}
                                  className="min-h-[36px] rounded-lg border border-blue-600/30 bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1.5 text-[11px] font-bold text-blue-800 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                                >
                                  Mark Completed
                                </button>
                              )}
                              {allowed.includes("rejected") && (
                                <button
                                  type="button"
                                  disabled={busyId === o._id}
                                  onClick={() => openActionModal(o._id, "rejected")}
                                  className="min-h-[36px] rounded-lg border border-red-600/30 bg-red-50 dark:bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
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
        </section>
      )}

      {/* Action Modal (Confirm / Reject with Customer Message) */}
      <Modal
        isOpen={Boolean(showActionModal)}
        onClose={() => setShowActionModal(null)}
        title={
          showActionModal?.action === "confirmed"
            ? "Confirm Takeaway Order"
            : showActionModal?.action === "ready"
            ? "Mark Takeaway Order Ready"
            : showActionModal?.action === "completed"
            ? "Complete Takeaway Order"
            : "Reject Takeaway Order"
        }
        description="Personalized Customer Message"
        maxWidth="max-w-md"
      >
        <div>
          <label
            htmlFor="takeaway-admin-msg"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-[#ede8df]/80 mb-2"
          >
            Message for Customer
          </label>
          <textarea
            id="takeaway-admin-msg"
            value={adminMessageInput}
            onChange={(e) => setAdminMessageInput(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Enter message to display to the customer…"
            className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] resize-none"
          />
          <span className="text-[11px] text-stone-500 dark:text-[#ede8df]/60 mt-1 block text-right">
            {adminMessageInput.length}/500
          </span>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            disabled={busyId === showActionModal?.id}
            onClick={() =>
              updateStatus(showActionModal.id, showActionModal.action, adminMessageInput)
            }
            className={`flex-1 min-h-[40px] rounded-full py-2.5 text-xs font-semibold text-white shadow-lg disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
              showActionModal?.action === "confirmed"
                ? "bg-linear-to-r from-emerald-600 to-teal-600 hover:brightness-110"
                : "bg-linear-to-r from-red-600 to-red-800 hover:brightness-110"
            }`}
          >
            {showActionModal?.action === "confirmed" ? "CONFIRM ORDER" : "REJECT ORDER"}
          </button>
          <button
            type="button"
            onClick={() => setShowActionModal(null)}
            className="min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 px-5 py-2.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Order Details Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder?.orderNumber || "Order Details"}
        description="Takeaway Order Dossier"
        maxWidth="max-w-lg"
      >
        {selectedOrder && (
          <>
            <div className="mb-4">
              <StatusTimeline status={selectedOrder.status} mode="order" />
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Customer Name</span>
                <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                  {selectedOrder.customerName}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Customer Phone</span>
                <a
                  href={`tel:${selectedOrder.customerPhone}`}
                  className="font-semibold text-amber-800 dark:text-[#c4956a] hover:underline"
                >
                  {selectedOrder.customerPhone}
                </a>
              </div>

              {selectedOrder.customerEmail && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="text-stone-600 dark:text-[#ede8df]/65 shrink-0">Customer Email</span>
                  <span className="font-semibold text-stone-900 dark:text-[#fcf9f5] truncate text-right">
                    {selectedOrder.customerEmail}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Pickup Date & Time</span>
                <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                  {selectedOrder.pickupDate || "—"}{" "}
                  {selectedOrder.pickupTime ? `at ${selectedOrder.pickupTime}` : ""}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Current Status</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                    selectedOrder.status === "confirmed"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : selectedOrder.status === "rejected"
                      ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                  }`}
                >
                  {selectedOrder.status}
                </span>
              </div>

              {/* Ordered Items */}
              <div className="rounded-xl bg-stone-50 dark:bg-white/[0.03] p-4 border border-amber-900/10 dark:border-white/10">
                <span className="block text-[11px] font-semibold text-stone-500 dark:text-[#ede8df]/60 uppercase tracking-wider mb-2">
                  Ordered Menu Items
                </span>
                <div className="divide-y divide-amber-900/10 dark:divide-white/10">
                  {(selectedOrder.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-2 text-xs text-stone-700 dark:text-[#ede8df]/85"
                    >
                      <div>
                        <span className="font-medium text-stone-900 dark:text-[#fcf9f5]">
                          {item.name}
                        </span>
                        <span className="ml-2 text-stone-500 dark:text-[#ede8df]/60">
                          × {item.quantity}
                        </span>
                      </div>
                      <span className="font-semibold">Rs {item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-2 border-t border-amber-900/10 dark:border-white/10 flex items-center justify-between font-bold text-sm text-stone-900 dark:text-[#fcf9f5]">
                  <span>Total Order Amount</span>
                  <span className="text-amber-800 dark:text-[#c4956a]">
                    Rs {selectedOrder.totalAmount}
                  </span>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="block text-[11px] font-semibold text-stone-500 dark:text-[#ede8df]/60 uppercase tracking-wider mb-1">
                    Special Instructions
                  </span>
                  <p className="text-stone-700 dark:text-[#ede8df]/85 italic">
                    "{selectedOrder.notes}"
                  </p>
                </div>
              )}

              {selectedOrder.adminMessage && (
                <div className="rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="block text-[11px] font-semibold text-stone-500 dark:text-[#ede8df]/60 uppercase tracking-wider mb-1">
                    Latest Admin Message
                  </span>
                  <p className="text-stone-700 dark:text-[#ede8df]/85">
                    {selectedOrder.adminMessage}
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {selectedOrder.status !== "confirmed" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedOrder._id;
                    setSelectedOrder(null);
                    openActionModal(id, "confirmed");
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-linear-to-r from-emerald-600 to-teal-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                >
                  CONFIRM ORDER
                </button>
              )}
              {selectedOrder.status !== "rejected" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedOrder._id;
                    setSelectedOrder(null);
                    openActionModal(id, "rejected");
                  }}
                  className="flex-1 min-h-[40px] rounded-full border border-red-600/30 bg-red-50 dark:bg-red-500/10 py-2.5 text-xs font-semibold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                >
                  REJECT ORDER
                </button>
              )}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
