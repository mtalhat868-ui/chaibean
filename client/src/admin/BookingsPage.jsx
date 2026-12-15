import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  Search,
  Calendar,
  Eye,
  RefreshCw,
  LayoutGrid,
  List,
  Download,
  Trash2,
} from "lucide-react";
import { adminFetch } from "./api";
import { useAdminCachedQuery, useAdminData, formatExactDateTime } from "./adminDataHooks";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import Modal from "../components/ui/Modal";
import StatusTimeline from "../components/ui/StatusTimeline";

const STATUS_FILTERS = ["all", "pending", "confirmed", "rejected", "cancelled"];

export default function BookingsPage() {
  const navigate = useNavigate();
  const dataCtx = useAdminData();
  const {
    data: bookingsData,
    loading,
    refreshing,
    refetch,
  } = useAdminCachedQuery("bookings:all", () => adminFetch("/api/admin/bookings"));

  const bookings = useMemo(() => bookingsData?.bookings || [], [bookingsData]);
  const source = bookingsData?.source || "database";
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all"); // 'all', 'today', 'upcoming'
  const [viewMode, setViewMode] = useState("table"); // 'table' or 'grid'
  const [busyId, setBusyId] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [adminMessageInput, setAdminMessageInput] = useState("");
  const [showMessageModal, setShowMessageModal] = useState(null); // null | { id, action, booking }
  const [deleteTarget, setDeleteTarget] = useState(null); // null | booking object

  function fetchBookings() {
    return refetch({ silent: true }).catch((err) => {
      if (err.status === 401) {
        navigate("/admin/login", { replace: true });
      } else {
        showToast(err.message || "Failed to load reservations.", "error");
      }
    });
  }

  async function setStatus(id, newStatus, adminMessage = "") {
    setBusyId(id);
    try {
      const updated = await adminFetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus, adminMessage }),
      });
      dataCtx?.invalidateCache("overview");
      if (selectedBooking && selectedBooking._id === id) {
        setSelectedBooking(updated);
      }
      showToast(
        `Reservation ${
          newStatus === "confirmed"
            ? "confirmed"
            : newStatus === "rejected"
            ? "rejected"
            : newStatus === "cancelled"
            ? "cancelled"
            : "updated"
        } successfully.`,
        "success"
      );
      setShowMessageModal(null);
      setAdminMessageInput("");
      await fetchBookings();
    } catch (err) {
      if (err.status === 401) navigate("/admin/login", { replace: true });
      else showToast(err.message || "Failed to update reservation.", "error");
    } finally {
      setBusyId("");
    }
  }

  async function deleteBookingRecord(id) {
    setBusyId(id);
    try {
      await adminFetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
      dataCtx?.invalidateCache("overview");
      if (selectedBooking && selectedBooking._id === id) {
        setSelectedBooking(null);
      }
      setDeleteTarget(null);
      showToast("Reservation permanently deleted from database.", "success");
      await fetchBookings();
    } catch (err) {
      if (err.status === 401) navigate("/admin/login", { replace: true });
      else showToast(err.message || "Failed to delete reservation.", "error");
    } finally {
      setBusyId("");
    }
  }

  function openActionModal(id, action, booking = null) {
    setShowMessageModal({ id, action, booking });
    if (action === "confirmed") {
      setAdminMessageInput(
        "Great news! Your table reservation has been CONFIRMED. Thank you for choosing ChaiBean. We look forward to welcoming you!"
      );
    } else if (action === "rejected") {
      setAdminMessageInput(
        "Unfortunately, your table reservation has been REJECTED as we are at capacity for that slot. Please contact us or book another available time."
      );
    } else if (action === "cancelled") {
      setAdminMessageInput(
        "Your table reservation has been CANCELLED as requested. Please reach out if you would like to reschedule."
      );
    } else {
      setAdminMessageInput(booking?.adminMessage || "");
    }
  }

  const filteredBookings = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const q = searchQuery.trim().toLowerCase();

    return bookings.filter((b) => {
      const matchesStatus = filter === "all" || b.status === filter;
      const matchesSearch =
        !q ||
        b.name?.toLowerCase().includes(q) ||
        b.phone?.toLowerCase().includes(q) ||
        b.email?.toLowerCase().includes(q) ||
        b.bookingRef?.toLowerCase().includes(q) ||
        b.note?.toLowerCase().includes(q);

      let matchesDate = true;
      if (dateFilter === "today") {
        matchesDate = b.date === todayStr;
      } else if (dateFilter === "upcoming") {
        matchesDate = b.date >= todayStr;
      }

      return matchesStatus && matchesSearch && matchesDate;
    });
  }, [bookings, filter, searchQuery, dateFilter]);

  const counts = useMemo(() => {
    return {
      all: bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      rejected: bookings.filter((b) => b.status === "rejected").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
    };
  }, [bookings]);

  function handleExportCsv() {
    const columns = [
      { key: "name", label: "Guest Name" },
      { key: "phone", label: "Phone" },
      { key: "date", label: "Reservation Date" },
      { key: "time", label: "Time Slot" },
      { key: "guests", label: "Guests Count" },
      { key: "status", label: "Status" },
      { key: "note", label: "Special Requests" },
      {
        key: (b) => (b.createdAt ? new Date(b.createdAt).toLocaleString() : ""),
        label: "Booked At",
      },
    ];
    exportToCsv("chaibean_reservations", filteredBookings, columns);
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a]">
          <CalendarClock className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base font-semibold text-stone-900 dark:text-[#f5f0e8]">
          Loading Floor Reservations…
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
              Floor Management
            </p>
            {source && (
              <span className="rounded-full bg-amber-900/10 dark:bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/75 uppercase tracking-wider">
                {source === "database" ? "Cloud Sync" : "Local Store"}
              </span>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Table Reservations
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65 leading-relaxed">
            Review guest arrivals, approve pending requests, and manage floor seating.
          </p>
        </div>

        {/* View mode toggle & actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-1 text-xs shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                viewMode === "table"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                  : "font-semibold text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                viewMode === "grid"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                  : "font-semibold text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Cards</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredBookings.length === 0}
            aria-label="Export reservations to CSV"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Export reservations to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={fetchBookings}
            aria-label="Refresh reservations"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Reload reservations"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a] ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh Bookings</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 backdrop-blur-xl shadow-sm">
        {/* Status Pills */}
        <div className="relative lg:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-1.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-0">
            {STATUS_FILTERS.map((st) => {
              const isActive = filter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`flex min-h-[44px] sm:min-h-[36px] shrink-0 snap-start whitespace-nowrap items-center gap-1.5 rounded-full px-4 py-1.5 text-xs capitalize transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                    isActive
                      ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                      : "font-semibold text-stone-700 dark:text-[#ede8df]/85 hover:bg-amber-900/5 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
                  }`}
                >
                  <span>{st}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs font-bold ${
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
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-[#16100b]/95 to-transparent sm:hidden" />
        </div>

        {/* Date Filter & Search Input */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-full border border-black/10 dark:border-white/10 bg-stone-50 dark:bg-[#0e0a07] p-0.5 text-xs">
            {["all", "today", "upcoming"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDateFilter(d)}
                className={`min-h-[32px] rounded-full px-3 py-1 font-semibold capitalize transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                  dateFilter === d
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                    : "text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-[#ede8df]/60" />
            <input
              type="text"
              placeholder="Search guest, phone, or note…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search reservations"
              className="min-h-[48px] sm:min-h-0 w-full sm:w-60 rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-[#0e0a07] py-2 pl-9 pr-4 text-base sm:text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-500 dark:placeholder:text-[#ede8df]/60 outline-none transition focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            />
          </div>
        </div>
      </div>

      {/* Reservations Display: Table View or Card View */}
      {filteredBookings.length === 0 ? (
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-8 sm:py-16 text-center shadow-sm">
          <CalendarClock className="mx-auto h-10 w-10 text-amber-700/60 dark:text-[#c4956a]/60" />
          <h3 className="mt-3 font-display text-lg font-semibold text-stone-900 dark:text-[#fcf9f5]">
            No Reservations Found
          </h3>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65">
            {searchQuery
              ? `No bookings match your search "${searchQuery}".`
              : "No reservations are currently listed under this filter."}
          </p>
        </div>
      ) : viewMode === "table" ? (
        <section className="overflow-hidden rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-amber-900/10 dark:border-white/10 bg-amber-900/5 dark:bg-black/20 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#ede8df]/60">
                  <th className="py-3.5 px-5">Guest Name</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Schedule</th>
                  <th className="py-3.5 px-4">Party</th>
                  <th className="py-3.5 px-4">Special Note</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="sticky right-0 z-10 bg-stone-100/95 dark:bg-[#1a130d]/95 backdrop-blur-md py-3.5 px-5 text-right shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.12)]">
                    Floor Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/5 dark:divide-white/5">
                {filteredBookings.map((b) => (
                  <tr
                    key={b._id}
                    className="transition hover:bg-amber-900/5 dark:hover:bg-white/5"
                  >
                    <td className="py-4 px-5 font-semibold text-stone-900 dark:text-[#fcf9f5]">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a] text-xs font-bold">
                          {b.name?.charAt(0)?.toUpperCase() || "G"}
                        </div>
                        <div>
                          <span>{b.name}</span>
                          <p className="text-xs text-stone-500 dark:text-[#ede8df]/60 font-mono">
                            {b.bookingRef || `ID: ${b._id.slice(-6)}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <a
                        href={`tel:${b.phone}`}
                        className="font-medium text-stone-800 dark:text-[#ede8df]/85 hover:text-amber-800 dark:hover:text-[#c4956a] hover:underline block"
                      >
                        {b.phone}
                      </a>
                      {b.email && (
                        <span className="text-xs text-stone-500 dark:text-[#ede8df]/60 truncate block max-w-[150px]">
                          {b.email}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 text-stone-900 dark:text-[#fcf9f5] font-medium">
                        <Calendar className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
                        <span>{b.date}</span>
                        <span className="text-amber-800 dark:text-[#c4956a] font-semibold">
                          at {b.time}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="rounded-md bg-amber-900/5 dark:bg-white/5 px-2.5 py-1 font-semibold text-stone-800 dark:text-[#fcf9f5]">
                        {b.guests} {b.guests === 1 ? "guest" : "guests"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-stone-600 dark:text-[#ede8df]/70 max-w-xs truncate">
                      {b.note ? (
                        `"${b.note}"`
                      ) : (
                        <span className="text-stone-400 dark:text-[#ede8df]/60">—</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                            b.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : b.status === "rejected"
                              ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                              : b.status === "cancelled"
                              ? "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-[#ede8df]/75"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                          }`}
                        >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {b.status}
                      </span>
                    </td>
                    <td className="sticky right-0 z-10 bg-white/95 dark:bg-[#16100b]/95 backdrop-blur-md py-4 px-5 text-right shadow-[-6px_0_12px_-6px_rgba(0,0,0,0.12)]">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          aria-label={`View reservation details for ${b.name}`}
                          className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-stone-50 dark:bg-white/5 p-1.5 text-stone-600 dark:text-[#ede8df]/75 hover:bg-stone-100 dark:hover:bg-white/10 hover:text-stone-900 dark:hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {b.status !== "confirmed" && b.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={busyId === b._id}
                            onClick={() => openActionModal(b._id, "confirmed", b)}
                            className="min-h-[34px] rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          >
                            Confirm
                          </button>
                        )}
                        {b.status !== "rejected" && b.status !== "cancelled" && (
                          <button
                            type="button"
                            disabled={busyId === b._id}
                            onClick={() => openActionModal(b._id, "rejected", b)}
                            className="min-h-[34px] rounded-xl border border-red-600/30 bg-red-50 dark:bg-red-500/10 px-2.5 py-1.5 text-xs font-bold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          >
                            Reject
                          </button>
                        )}
                        {(b.status === "pending" || b.status === "confirmed") && (
                          <button
                            type="button"
                            disabled={busyId === b._id}
                            onClick={() => openActionModal(b._id, "cancelled", b)}
                            className="min-h-[34px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-100 dark:bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          >
                            Cancel
                          </button>
                        )}
                        {(b.status === "rejected" || b.status === "cancelled") && (
                          <button
                            type="button"
                            disabled={busyId === b._id}
                            onClick={() => setDeleteTarget(b)}
                            aria-label={`Delete reservation for ${b.name}`}
                            className="min-h-[34px] inline-flex items-center gap-1 rounded-xl border border-red-600/30 bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                            title="Permanently Delete Reservation"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* Cards Grid View */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBookings.map((b) => (
            <div
              key={b._id}
              className="flex flex-col justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-5 shadow-sm transition hover:border-amber-700/40 dark:hover:border-[#c4956a]/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-700/15 text-amber-800 dark:text-[#c4956a] font-bold text-sm">
                      {b.name?.charAt(0)?.toUpperCase() || "G"}
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#fcf9f5]">
                        {b.name}
                      </h3>
                      <p className="text-xs text-stone-600 dark:text-[#ede8df]/65">{b.phone}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                      b.status === "confirmed"
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : b.status === "rejected"
                        ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                        : b.status === "cancelled"
                        ? "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-[#ede8df]/75"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    }`}
                  >
                    {b.status}
                  </span>
                </div>

                <div className="mt-4 space-y-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-stone-50/80 dark:bg-white/[0.03] p-3 text-xs">
                  {b.bookingRef && (
                    <div className="flex items-center justify-between">
                      <span className="text-stone-600 dark:text-[#ede8df]/65">Booking Ref</span>
                      <span className="font-mono font-semibold text-amber-800 dark:text-[#c4956a]">
                        {b.bookingRef}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 dark:text-[#ede8df]/65">Date & Time</span>
                    <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                      {b.date} at {b.time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-stone-600 dark:text-[#ede8df]/65">Table Party</span>
                    <span className="font-semibold text-amber-800 dark:text-[#c4956a]">
                      {b.guests} Guests
                    </span>
                  </div>
                  {b.note && (
                    <div className="pt-2 border-t border-amber-900/10 dark:border-white/10">
                      <p className="text-stone-700 dark:text-[#ede8df]/75 italic">"{b.note}"</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2 pt-3 border-t border-amber-900/10 dark:border-white/10">
                {b.status !== "confirmed" && b.status !== "cancelled" && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => openActionModal(b._id, "confirmed", b)}
                    className="flex-1 min-h-[38px] rounded-xl bg-linear-to-r from-emerald-600 to-teal-600 py-2 text-xs font-semibold text-white shadow hover:brightness-110 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                  >
                    Confirm
                  </button>
                )}
                {b.status !== "rejected" && b.status !== "cancelled" && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => openActionModal(b._id, "rejected", b)}
                    className="flex-1 min-h-[38px] rounded-xl border border-red-600/30 bg-red-50 dark:bg-red-500/10 py-2 text-xs font-semibold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                  >
                    Reject
                  </button>
                )}
                {(b.status === "pending" || b.status === "confirmed") && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => openActionModal(b._id, "cancelled", b)}
                    className="min-h-[38px] rounded-xl border border-stone-300 dark:border-white/15 bg-stone-100 dark:bg-white/5 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                  >
                    Cancel
                  </button>
                )}
                {(b.status === "rejected" || b.status === "cancelled") && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => setDeleteTarget(b)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2 px-3 text-xs font-semibold text-white shadow hover:bg-red-700 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                {b.status !== "pending" && (
                  <button
                    type="button"
                    disabled={busyId === b._id}
                    onClick={() => setStatus(b._id, "pending")}
                    className="min-h-[38px] rounded-xl border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 px-3 py-2 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                    title="Mark Pending"
                  >
                    Pending
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Modal with personalized message */}
      <Modal
        isOpen={Boolean(showMessageModal)}
        onClose={() => setShowMessageModal(null)}
        title={
          showMessageModal?.action === "confirmed"
            ? "Confirm Reservation"
            : showMessageModal?.action === "cancelled"
            ? "Cancel Reservation"
            : "Reject Reservation"
        }
        description="Personalized Customer Message"
        maxWidth="max-w-md"
      >
        <div>
          <label
            htmlFor="booking-admin-msg"
            className="block text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-[#ede8df]/80 mb-2"
          >
            Message for Customer
          </label>
          <textarea
            id="booking-admin-msg"
            value={adminMessageInput}
            onChange={(e) => setAdminMessageInput(e.target.value)}
            rows={4}
            maxLength={500}
            className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] resize-none"
            placeholder="Enter a message to be shown to the customer…"
          />
          <span className="text-xs text-stone-500 dark:text-[#ede8df]/60 mt-1 block text-right">
            {adminMessageInput.length}/500
          </span>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            disabled={busyId === showMessageModal?.id}
            onClick={() => setStatus(showMessageModal.id, showMessageModal.action, adminMessageInput)}
            className={`flex-1 min-h-[40px] rounded-full py-2.5 text-xs font-semibold text-white shadow-lg disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
              showMessageModal?.action === "confirmed"
                ? "bg-linear-to-r from-emerald-600 to-teal-600 hover:brightness-110"
                : "bg-linear-to-r from-red-600 to-red-800 hover:brightness-110"
            }`}
          >
            {showMessageModal?.action === "confirmed"
              ? "CONFIRM BOOKING"
              : showMessageModal?.action === "cancelled"
              ? "CANCEL BOOKING"
              : "REJECT BOOKING"}
          </button>
          <button
            type="button"
            onClick={() => setShowMessageModal(null)}
            className="min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 px-5 py-2.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Reservation Permanently?"
        description="Remove from Database"
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div>
            <p className="text-xs leading-relaxed text-stone-700 dark:text-[#ede8df]/80">
              Do you want to keep <span className="font-semibold text-stone-900 dark:text-white">{deleteTarget.name}</span>&apos;s{" "}
              <span className="capitalize font-semibold">{deleteTarget.status}</span> reservation ({deleteTarget.date} at {deleteTarget.time}) in the database, or permanently delete it? Once deleted, it cannot be recovered.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                disabled={busyId === deleteTarget._id}
                onClick={() => deleteBookingRecord(deleteTarget._id)}
                className="flex-1 min-h-[40px] rounded-full bg-red-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-red-700 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                {busyId === deleteTarget._id ? "Deleting…" : "Delete Permanently"}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 px-5 py-2.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
              >
                Keep in Database
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reservation Details Modal */}
      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={selectedBooking?.name || "Reservation Details"}
        description="Guest Reservation Dossier"
        maxWidth="max-w-md"
      >
        {selectedBooking && (
          <>
            <div className="mb-4">
              <StatusTimeline status={selectedBooking.status} mode="booking" />
            </div>
            <div className="space-y-3 text-xs">
              {selectedBooking.bookingRef && (
                <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="text-stone-600 dark:text-[#ede8df]/65">Booking Reference</span>
                  <span className="font-mono font-semibold text-amber-800 dark:text-[#c4956a]">
                    {selectedBooking.bookingRef}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Contact Phone</span>
                <a
                  href={`tel:${selectedBooking.phone}`}
                  className="font-semibold text-amber-800 dark:text-[#c4956a] hover:underline"
                >
                  {selectedBooking.phone}
                </a>
              </div>

              {selectedBooking.email && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="text-stone-600 dark:text-[#ede8df]/65 shrink-0">Email</span>
                  <span className="font-semibold text-stone-900 dark:text-[#fcf9f5] truncate text-right">
                    {selectedBooking.email}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Date of Reservation</span>
                <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                  {selectedBooking.date}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Seating Time</span>
                <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                  {selectedBooking.time}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Total Party Size</span>
                <span className="font-semibold text-amber-800 dark:text-[#c4956a]">
                  {selectedBooking.guests} Guests
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Submitted At</span>
                <span className="font-semibold text-stone-900 dark:text-[#fcf9f5]">
                  {formatExactDateTime(selectedBooking.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                <span className="text-stone-600 dark:text-[#ede8df]/65">Current Status</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    selectedBooking.status === "confirmed"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : selectedBooking.status === "rejected"
                      ? "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                  }`}
                >
                  {selectedBooking.status}
                </span>
              </div>

              {selectedBooking.adminMessage && (
                <div className="rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="block text-xs font-semibold text-stone-500 dark:text-[#ede8df]/60 uppercase tracking-wider mb-1">
                    Latest Admin Message
                  </span>
                  <p className="text-stone-700 dark:text-[#ede8df]/85">
                    {selectedBooking.adminMessage}
                  </p>
                </div>
              )}

              {selectedBooking.note && (
                <div className="rounded-xl bg-stone-50 dark:bg-white/[0.03] p-3 border border-amber-900/10 dark:border-white/10">
                  <span className="block text-xs font-semibold text-stone-500 dark:text-[#ede8df]/60 uppercase tracking-wider mb-1">
                    Special Request
                  </span>
                  <p className="text-stone-700 dark:text-[#ede8df]/85 italic">
                    "{selectedBooking.note}"
                  </p>
                </div>
              )}
            </div>

            {/* Status Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {selectedBooking.status !== "confirmed" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedBooking._id;
                    setSelectedBooking(null);
                    openActionModal(id, "confirmed");
                  }}
                  className="flex-1 min-h-[40px] rounded-full bg-linear-to-r from-emerald-600 to-teal-600 py-2.5 text-xs font-semibold text-white shadow-lg hover:brightness-110 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                >
                  CONFIRM BOOKING
                </button>
              )}
              {selectedBooking.status !== "rejected" && (
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedBooking._id;
                    setSelectedBooking(null);
                    openActionModal(id, "rejected");
                  }}
                  className="flex-1 min-h-[40px] rounded-full border border-red-600/30 bg-red-50 dark:bg-red-500/10 py-2.5 text-xs font-semibold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                >
                  REJECT BOOKING
                </button>
              )}
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
