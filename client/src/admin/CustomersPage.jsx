import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Search,
  RefreshCw,
  AlertCircle,
  X,
  Download,
} from "lucide-react";
import { getCustomers } from "./api";
import { exportToCsv } from "../lib/exportCsv";

export default function CustomersPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("current"); // "current" | "historical" | "all"
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  function loadCustomers() {
    setRefreshing(true);
    getCustomers()
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load customer records.");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    getCustomers()
      .then((res) => {
        if (!active) return;
        setData(res);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load customer records.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentMonthCustomers = data?.currentMonthCustomers || [];
  const historicalCustomers = data?.historicalCustomers || [];
  const allCustomers = data?.allCustomers || [];

  const displayList =
    activeTab === "current"
      ? currentMonthCustomers
      : activeTab === "historical"
      ? historicalCustomers
      : allCustomers;

  const filtered = displayList.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.phone && c.phone.includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q))
    );
  });

  function handleExportCsv() {
    const columns = [
      { key: "name", label: "Customer Name" },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "totalOrders", label: "Total Orders" },
      { key: "totalSpent", label: "Total Spent (Rs)" },
      {
        key: (c) => (c.lastVisited ? new Date(c.lastVisited).toLocaleDateString() : ""),
        label: "Last Visited",
      },
    ];
    exportToCsv("chaibean_customers", filtered, columns);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-700/15 text-[#c4956a] animate-pulse">
          <Users className="h-8 w-8" />
        </div>
        <p className="font-display text-xl font-bold">Loading Customer Directory…</p>
        <p className="text-xs opacity-60">Organizing current month patrons and historical archive</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-red-950/20 p-8 text-center backdrop-blur-xl">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h3 className="mt-3 font-display text-xl font-bold text-red-300">Customer Load Error</h3>
        <p className="mt-2 text-xs opacity-75">{error}</p>
        <button
          type="button"
          onClick={loadCustomers}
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
            <span className="flex h-2.5 w-2.5 rounded-full bg-teal-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Patron Directory & Retention
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Customer Management
          </h1>
          <p className="mt-1 text-xs opacity-65 leading-relaxed">
            Consolidated records of café patrons across online orders, floor reservations, and spend history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            aria-label="Export patrons to CSV"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-[#16100b]/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm"
            title="Export patrons to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadCustomers}
            disabled={refreshing}
            aria-label="Refresh patrons"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-[#16100b]/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-700 dark:text-[#c4956a]" : ""}`} />
            <span>{refreshing ? "Syncing…" : "Refresh Patrons"}</span>
          </button>
        </div>
      </div>

      {/* Rollover KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600 dark:text-teal-400">
            Active Current Month
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {currentMonthCustomers.length}
          </p>
          <p className="mt-2 text-xs opacity-60">Patrons with orders or table visits this month</p>
        </div>

        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
            Archived Historical
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {historicalCustomers.length}
          </p>
          <p className="mt-2 text-xs opacity-60">Preserved business history from prior monthly periods</p>
        </div>

        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            Total Patron Base
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {allCustomers.length}
          </p>
          <p className="mt-2 text-xs opacity-60">All-time lifetime customer relationships</p>
        </div>
      </div>

      {/* Tabs & Search Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 backdrop-blur-xl shadow-sm">
        {/* Tabs */}
        <div className="relative lg:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap rounded-full border border-black/10 dark:border-white/10 p-1 text-xs font-semibold bg-black/2 dark:bg-white/2 gap-1.5 sm:gap-1 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-1">
            <button
              type="button"
              onClick={() => setActiveTab("current")}
              className={`min-h-[44px] sm:min-h-0 shrink-0 snap-start whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 text-xs transition ${
                activeTab === "current"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                  : "text-stone-700 dark:text-[#ede8df]/85 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              Current Month ({currentMonthCustomers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("historical")}
              className={`min-h-[44px] sm:min-h-0 shrink-0 snap-start whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 text-xs transition ${
                activeTab === "historical"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                  : "text-stone-700 dark:text-[#ede8df]/85 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              Archived ({historicalCustomers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`min-h-[44px] sm:min-h-0 shrink-0 snap-start whitespace-nowrap rounded-full px-3.5 sm:px-4 py-1.5 text-xs transition ${
                activeTab === "all"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                  : "text-stone-700 dark:text-[#ede8df]/85 hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              All ({allCustomers.length})
            </button>
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-[#16100b]/95 to-transparent sm:hidden" />
        </div>

        {/* Search */}
        <div className="relative lg:max-w-xs w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 opacity-50" />
          <input
            type="text"
            placeholder="Search by patron name or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search patrons"
            className="min-h-[48px] sm:min-h-0 w-full rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-white/5 py-2 sm:py-1.5 pl-10 sm:pl-9 pr-3 text-base sm:text-xs outline-none focus:border-amber-700 dark:focus:border-[#c4956a]"
          />
        </div>
      </div>

      {/* Customer Table */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        {filtered.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-stone-700 dark:text-[#ede8df]/80 text-sm sm:text-xs">
            <Users className="mx-auto h-8 w-8 text-amber-700 dark:text-[#c4956a] mb-2" />
            <p className="font-semibold">No customer records found matching current view.</p>
            <p className="mt-1 text-xs opacity-75">Try switching tabs or clearing your search.</p>
          </div>
        ) : (
          <>
          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {filtered.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-black/5 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.03] p-4 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a] font-bold text-xs">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-900 dark:text-[#f5f0e8] truncate">{c.name}</p>
                      {c.phone && <p className="text-xs opacity-70 font-mono">{c.phone}</p>}
                    </div>
                  </div>
                  <span className="shrink-0 font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    Rs {c.totalSpent.toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs opacity-75">
                  <span>{c.totalOrders} orders · {c.reservationsCount || 0} tables</span>
                  <span>
                    {new Date(c.mostRecentDate).toLocaleDateString([], {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div className="pt-2 border-t border-black/5 dark:border-white/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(c)}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:bg-amber-500/20 transition"
                  >
                    View History
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-black/5 dark:border-white/10 text-xs font-bold uppercase tracking-wider opacity-60">
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Total Orders</th>
                  <th className="py-3 px-4">Total Spent</th>
                  <th className="py-3 px-4">Table Bookings</th>
                  <th className="py-3 px-4">Latest Activity</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="transition hover:bg-black/2 dark:hover:bg-white/2"
                  >
                    <td className="py-4 px-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a] font-bold text-xs">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-bold text-stone-900 dark:text-[#f5f0e8]">{c.name}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 opacity-80">
                      <div>
                        {c.phone && <p>{c.phone}</p>}
                        {c.email && <p className="text-xs opacity-60">{c.email}</p>}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-bold">{c.totalOrders} orders</td>
                    <td className="py-4 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      Rs {c.totalSpent.toLocaleString()}
                    </td>
                    <td className="py-4 px-4 opacity-80">
                      {c.reservationsCount > 0 ? (
                        <span className="rounded-md bg-black/5 dark:bg-white/5 px-2 py-0.5 font-medium">
                          {c.reservationsCount} tables
                        </span>
                      ) : (
                        <span className="opacity-40">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4 opacity-75">
                      {new Date(c.mostRecentDate).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(c)}
                        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:bg-amber-500/20 transition"
                      >
                        View History
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {/* CUSTOMER HISTORY MODAL */}
      <AnimatePresence>
        {selectedCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCustomer(null)}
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
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-[#c4956a]">
                    Patron History Dossier
                  </span>
                  <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-[#f5f0e8]">{selectedCustomer.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Summary */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-black/5 dark:border-white/5 p-3">
                  <span className="opacity-60">Total Spent</span>
                  <p className="text-base font-bold text-emerald-500">
                    Rs {selectedCustomer.totalSpent.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-2xl border border-black/5 dark:border-white/5 p-3">
                  <span className="opacity-60">Total Orders</span>
                  <p className="text-base font-bold">{selectedCustomer.totalOrders}</p>
                </div>
              </div>

              {/* Order History */}
              <div className="mt-5">
                <h4 className="font-bold mb-2">Order History</h4>
                {selectedCustomer.orderHistory?.length === 0 ? (
                  <p className="opacity-60">No direct café orders recorded.</p>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {selectedCustomer.orderHistory.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-xl border border-black/5 dark:border-white/5 p-2.5"
                      >
                        <div>
                          <span className="font-bold">{h.orderNumber}</span>
                          <p className="opacity-60 text-xs">
                            {new Date(h.date).toLocaleDateString()} · {h.itemsCount} items
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-emerald-500">Rs {h.totalAmount}</span>
                          <p className="text-xs capitalize opacity-70">{h.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reservation History */}
              <div className="mt-5">
                <h4 className="font-bold mb-2">Table Reservations</h4>
                {selectedCustomer.reservationHistory?.length === 0 ? (
                  <p className="opacity-60">No table reservations recorded.</p>
                ) : (
                  <div className="space-y-2 max-h-36 overflow-y-auto">
                    {selectedCustomer.reservationHistory.map((r, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between rounded-xl border border-black/5 dark:border-white/5 p-2.5"
                      >
                        <div>
                          <span className="font-bold">
                            {r.date} at {r.time}
                          </span>
                          {r.note && <p className="opacity-60 text-xs">"{r.note}"</p>}
                        </div>
                        <span className="rounded-md bg-black/5 dark:bg-white/5 px-2 py-0.5 font-bold">
                          {r.guests} guests
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
