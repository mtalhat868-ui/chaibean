import { useEffect, useState } from "react";
import {
  RefreshCw,
  Search,
  CheckCircle,
  RotateCcw,
  AlertCircle,
  Download,
} from "lucide-react";
import { getReturns, updateReturnStatus } from "./api";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import Modal from "../components/ui/Modal";
import Select from "../components/ui/Select";

const ORDER_STATUS_OPTIONS = [
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
  { value: "rejected", label: "Rejected" },
  { value: "confirmed", label: "Confirmed (Reinstate)" },
];

const RETURN_STATUS_OPTIONS = [
  { value: "requested", label: "Requested" },
  { value: "approved", label: "Approved" },
  { value: "refunded", label: "Refunded" },
  { value: "rejected", label: "Rejected" },
  { value: "none", label: "None" },
];

export default function ReturnsPage() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Manage modal
  const [selectedReturn, setSelectedReturn] = useState(null);
  const [returnStatus, setReturnStatus] = useState("approved");
  const [orderStatus, setOrderStatus] = useState("cancelled");
  const [returnReason, setReturnReason] = useState("");
  const [updating, setUpdating] = useState(false);

  function loadReturns() {
    setRefreshing(true);
    getReturns()
      .then((res) => {
        setReturns(res.returns || []);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load returns and cancellations.");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    getReturns()
      .then((res) => {
        if (!active) return;
        setReturns(res.returns || []);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load returns and cancellations.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openManageModal(ret) {
    setSelectedReturn(ret);
    setReturnStatus(ret.returnStatus || "approved");
    setOrderStatus(ret.status || "cancelled");
    setReturnReason(ret.returnReason || "");
  }

  async function handleSaveReturn(e) {
    e.preventDefault();
    if (!selectedReturn) return;

    setUpdating(true);
    try {
      const updated = await updateReturnStatus(selectedReturn._id, {
        status: orderStatus,
        returnStatus,
        returnReason: returnReason.trim(),
      });

      setReturns((prev) =>
        prev.map((r) => (r._id === selectedReturn._id ? updated : r))
      );
      showToast("Return record updated successfully.", "success");
      setSelectedReturn(null);
    } catch (err) {
      showToast(err.message || "Failed to update return status.", "error");
    } finally {
      setUpdating(false);
    }
  }

  function handleExportCsv() {
    const columns = [
      { key: "orderNumber", label: "Order Number" },
      { key: "customerName", label: "Customer Name" },
      { key: "customerPhone", label: "Customer Phone" },
      { key: "totalAmount", label: "Order Total (Rs)" },
      { key: "status", label: "Order Status" },
      { key: "returnStatus", label: "Return Status" },
      { key: "returnReason", label: "Return Reason" },
      {
        key: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : ""),
        label: "Date",
      },
    ];
    exportToCsv("chaibean_returns", filtered, columns);
  }

  const filtered = returns.filter((r) => {
    const matchesFilter =
      statusFilter === "all" ||
      r.status === statusFilter ||
      r.returnStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.orderNumber.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.customerPhone.includes(q);
    return matchesFilter && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-700/15 text-[#c4956a]">
          <RotateCcw className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base text-stone-900 dark:text-[#f5f0e8]">Loading returns and cancellations…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/20 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-700 dark:bg-[#c4956a]" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Reversals & Audit Stream
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Returns & Cancellations
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65 leading-relaxed">
            Audit cancelled orders, unconfirmed tickets, item reversals, and refund authorizations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            aria-label="Export returns to CSV"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Export returns to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadReturns}
            disabled={refreshing}
            aria-label="Refresh returns"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-700 dark:text-[#c4956a]" : ""}`} />
            <span>{refreshing ? "Syncing…" : "Refresh Returns"}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 backdrop-blur-xl shadow-sm">
        <div className="relative lg:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-1.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-0">
            {["all", "cancelled", "returned", "pending"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[44px] sm:min-h-[36px] shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                  statusFilter === st
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                    : "text-stone-700 dark:text-[#ede8df]/85 hover:bg-amber-900/5 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-[#16100b]/95 to-transparent sm:hidden" />
        </div>

        <div className="relative lg:max-w-xs w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 text-stone-400 dark:text-[#ede8df]/60" />
          <input
            type="text"
            placeholder="Search order #, patron…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search returns"
            className="min-h-[48px] sm:min-h-0 w-full rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-[#0e0a07] py-2 pl-10 sm:pl-9 pr-3 text-base sm:text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-500 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          />
        </div>
      </div>

      {/* Table */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        {filtered.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-stone-700 dark:text-[#ede8df]/80 text-sm sm:text-xs">
            <CheckCircle className="mx-auto h-8 w-8 text-emerald-500 mb-2" />
            <p className="font-semibold">No returns or cancellations recorded for current view.</p>
            <p className="mt-1 text-xs opacity-75">Try another status filter or clear your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-amber-900/10 dark:border-white/10 bg-amber-900/5 dark:bg-black/20 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#ede8df]/60">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Order Status</th>
                  <th className="py-3 px-4">Return / Reversal Status</th>
                  <th className="py-3 px-4">Reason / Notes</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/5 dark:divide-white/5">
                {filtered.map((ret) => (
                  <tr
                    key={ret._id}
                    className="transition hover:bg-amber-900/5 dark:hover:bg-white/5"
                  >
                    <td className="py-4 px-4 font-mono font-bold text-amber-800 dark:text-[#c4956a]">
                      {ret.orderNumber}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-stone-900 dark:text-[#f5f0e8]">{ret.customerName}</p>
                      <p className="text-xs text-stone-600 dark:text-[#ede8df]/60">{ret.customerPhone}</p>
                    </td>
                    <td className="py-4 px-4 font-bold text-red-700 dark:text-red-400">
                      Rs {ret.totalAmount}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          ret.status === "cancelled" || ret.status === "returned"
                            ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {ret.status}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="rounded-md bg-amber-900/5 dark:bg-white/5 px-2 py-0.5 font-bold uppercase text-xs tracking-wider text-stone-700 dark:text-[#ede8df]/80">
                        {ret.returnStatus || "None"}
                      </span>
                    </td>
                    <td className="py-4 px-4 max-w-xs text-stone-700 dark:text-[#ede8df]/75">
                      <p className="line-clamp-2">{ret.returnReason || "No specific reason provided."}</p>
                    </td>
                    <td className="py-4 px-4 text-stone-600 dark:text-[#ede8df]/70">
                      {new Date(ret.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openManageModal(ret)}
                        className="min-h-[36px] rounded-lg border border-amber-700/30 bg-amber-50 dark:border-[#c4956a]/30 dark:bg-[#c4956a]/10 px-3 py-1 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:bg-amber-100 dark:hover:bg-[#c4956a]/20 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MANAGE RETURN MODAL */}
      <Modal
        isOpen={Boolean(selectedReturn)}
        onClose={() => !updating && setSelectedReturn(null)}
        title={selectedReturn?.orderNumber || "Audit Return Ticket"}
        description="Audit Return Ticket"
        maxWidth="max-w-md"
      >
        {selectedReturn && (
          <form onSubmit={handleSaveReturn} className="space-y-4 text-xs">
            <div className="rounded-2xl border border-amber-900/10 dark:border-white/10 bg-stone-50 dark:bg-white/[0.03] p-3 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Customer:</span>
                <span className="font-bold text-stone-900 dark:text-[#f5f0e8]">{selectedReturn.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Order Value:</span>
                <span className="font-bold text-red-700 dark:text-red-400">Rs {selectedReturn.totalAmount}</span>
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">Order Status</label>
              <Select
                value={orderStatus}
                onChange={setOrderStatus}
                options={ORDER_STATUS_OPTIONS}
                aria-label="Order Status"
              />
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">Return / Refund Status</label>
              <Select
                value={returnStatus}
                onChange={setReturnStatus}
                options={RETURN_STATUS_OPTIONS}
                aria-label="Return or Refund Status"
              />
            </div>

            <div>
              <label htmlFor="return-reason-notes" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
                Reason / Return Log Notes
              </label>
              <textarea
                id="return-reason-notes"
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Document reason for return, food temperature, customer change of mind, cashier refund…"
                className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-xs text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={updating}
                onClick={() => setSelectedReturn(null)}
                className="flex-1 min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 py-2.5 font-bold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="flex-1 min-h-[40px] rounded-full bg-linear-to-r from-red-600 to-amber-700 text-white py-2.5 font-bold shadow-lg hover:brightness-110 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
              >
                {updating ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
