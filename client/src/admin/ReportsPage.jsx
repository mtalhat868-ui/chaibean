import { useEffect, useState } from "react";
import {
  RefreshCw,
  Search,
  CheckCircle,
  MessageSquareWarning,
  AlertCircle,
  Download,
} from "lucide-react";
import { getReports, updateReportStatus } from "./api";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import Modal from "../components/ui/Modal";
import Select from "../components/ui/Select";

const STATUS_FILTERS = ["all", "pending", "in-review", "resolved"];
const REVIEW_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in-review", label: "In Review" },
  { value: "resolved", label: "Resolved" },
];

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Review modal
  const [reviewingReport, setReviewingReport] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("in-review");
  const [adminNotes, setAdminNotes] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  function loadReports() {
    setRefreshing(true);
    getReports()
      .then((res) => {
        setReports(res.reports || []);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load reports and complaints.");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    getReports()
      .then((res) => {
        if (!active) return;
        setReports(res.reports || []);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load reports and complaints.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openReviewModal(rep) {
    setReviewingReport(rep);
    setReviewStatus(rep.status || "in-review");
    setAdminNotes(rep.adminNotes || "");
  }

  async function handleSaveReview(e) {
    e.preventDefault();
    if (!reviewingReport) return;

    setSavingStatus(true);
    try {
      const updated = await updateReportStatus(
        reviewingReport._id,
        reviewStatus,
        adminNotes
      );
      setReports((prev) =>
        prev.map((r) => (r._id === reviewingReport._id ? updated : r))
      );
      showToast("Report status updated successfully.", "success");
      setReviewingReport(null);
    } catch (err) {
      showToast(err.message || "Could not update report status.", "error");
    } finally {
      setSavingStatus(false);
    }
  }

  function handleExportCsv() {
    const columns = [
      { key: "reportNumber", label: "Report Number" },
      { key: "category", label: "Category" },
      { key: "customerName", label: "Customer Name" },
      { key: "customerEmail", label: "Customer Email" },
      { key: "customerPhone", label: "Customer Phone" },
      { key: "relatedOrderId", label: "Related Order" },
      { key: "message", label: "Message / Feedback" },
      { key: "status", label: "Status" },
      { key: "adminNotes", label: "Admin Resolution Notes" },
      {
        key: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : ""),
        label: "Created At",
      },
    ];
    exportToCsv("chaibean_reports", filtered, columns);
  }

  const filtered = reports.filter((r) => {
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.reportNumber.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.message.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-700/15 text-[#c4956a]">
          <MessageSquareWarning className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base text-ink dark:text-ink">Loading reports and feedback…</p>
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
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-700 dark:bg-brand" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-brand">
              Quality Assurance & Customer Feedback
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink dark:text-ink">
            Reports & Complaints
          </h1>
          <p className="mt-1 text-xs text-ink-muted dark:text-ink/65 leading-relaxed">
            Customer inquiries, service complaints, roastery feedback, and resolution telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            aria-label="Export reports to CSV"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-card/90 px-4 py-2 text-xs font-semibold text-ink dark:text-ink backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
            title="Export reports to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-brand" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadReports}
            disabled={refreshing}
            aria-label="Refresh reports"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-card/90 px-4 py-2 text-xs font-semibold text-ink dark:text-ink backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-700 dark:text-brand" : ""}`} />
            <span>{refreshing ? "Syncing…" : "Refresh Reports"}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-card/90 p-4 backdrop-blur-xl shadow-sm">
        <div className="relative lg:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap items-center gap-2 sm:gap-1.5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-0">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[44px] sm:min-h-[36px] shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold capitalize transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand ${
                  statusFilter === st
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-espresso-deep"
                    : "text-ink-muted dark:text-ink/85 hover:bg-amber-900/5 dark:hover:bg-white/5 hover:text-ink dark:hover:text-ink"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-card/95 to-transparent sm:hidden" />
        </div>

        <div className="relative lg:max-w-xs w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 text-stone-400 dark:text-ink/60" />
          <input
            type="text"
            placeholder="Search complaints, customer…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search reports"
            className="min-h-[48px] sm:min-h-0 w-full rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-card py-2 pl-10 sm:pl-9 pr-3 text-base sm:text-xs text-ink dark:text-[#fcf9f5] placeholder:text-stone-500 dark:placeholder:text-ink/60 outline-none focus:border-amber-700 dark:focus:border-brand focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
          />
        </div>
      </div>

      {/* Reports Table */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-card/90 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        {filtered.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-ink-muted dark:text-ink/80 text-sm sm:text-xs">
            <CheckCircle className="mx-auto h-8 w-8 text-emerald-500 mb-2" />
            <p className="font-semibold">No reports or complaints matching your criteria.</p>
            <p className="mt-1 text-xs opacity-75">Try switching the status filter or clearing your search.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-amber-900/10 dark:border-white/10 bg-amber-900/5 dark:bg-black/20 text-xs font-bold uppercase tracking-wider text-ink-muted dark:text-ink/60">
                  <th className="py-3 px-4">Ticket #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Complaint / Report</th>
                  <th className="py-3 px-4">Related Order</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/5 dark:divide-white/5">
                {filtered.map((rep) => (
                  <tr
                    key={rep._id}
                    className="transition hover:bg-amber-900/5 dark:hover:bg-white/5"
                  >
                    <td className="py-4 px-4 font-mono font-bold text-amber-800 dark:text-brand">
                      {rep.reportNumber}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-ink dark:text-ink">{rep.customerName}</p>
                      <p className="text-xs text-ink-muted dark:text-ink/60">{rep.customerPhone || rep.customerEmail || "Website Guest"}</p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="rounded-md bg-amber-900/5 dark:bg-white/5 px-2 py-0.5 font-medium text-ink dark:text-ink/85">
                        {rep.category}
                      </span>
                    </td>
                    <td className="py-4 px-4 max-w-xs">
                      <p className="line-clamp-2 leading-relaxed text-ink-muted dark:text-ink/80">"{rep.message}"</p>
                    </td>
                    <td className="py-4 px-4 text-ink-muted dark:text-ink/75 font-mono">
                      {rep.relatedOrderId ? rep.relatedOrderId : "—"}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          rep.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : rep.status === "in-review"
                            ? "bg-amber-100 text-amber-900 dark:bg-brand/20 dark:text-brand"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {rep.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-ink-muted dark:text-ink/70">
                      {new Date(rep.createdAt).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openReviewModal(rep)}
                        className="min-h-[36px] rounded-lg border border-amber-700/30 bg-amber-50 dark:border-brand/30 dark:bg-brand/10 px-3 py-1 text-xs font-bold text-amber-800 dark:text-brand hover:bg-amber-100 dark:hover:bg-[#c4956a]/20 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* REVIEW & RESOLUTION MODAL */}
      <Modal
        isOpen={Boolean(reviewingReport)}
        onClose={() => !savingStatus && setReviewingReport(null)}
        title={reviewingReport?.reportNumber || "Review Ticket"}
        description="Review Ticket & Resolution"
        maxWidth="max-w-lg"
      >
        {reviewingReport && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl border border-amber-900/10 dark:border-white/10 bg-stone-50 dark:bg-white/[0.03] p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-ink-muted dark:text-ink/65">Customer:</span>
                <span className="font-bold text-ink dark:text-ink">{reviewingReport.customerName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-ink-muted dark:text-ink/65 shrink-0">Contact:</span>
                <span className="text-ink dark:text-ink/85 truncate text-right">{reviewingReport.customerPhone || reviewingReport.customerEmail || "Not provided"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted dark:text-ink/65">Category:</span>
                <span className="font-bold text-ink dark:text-ink">{reviewingReport.category}</span>
              </div>
              {reviewingReport.relatedOrderId && (
                <div className="flex justify-between">
                  <span className="text-ink-muted dark:text-ink/65">Related Order:</span>
                  <span className="font-mono font-bold text-amber-800 dark:text-brand">{reviewingReport.relatedOrderId}</span>
                </div>
              )}
              <div className="pt-2 border-t border-amber-900/10 dark:border-white/10">
                <span className="text-ink-muted dark:text-ink/65 block mb-1">Customer Description:</span>
                <p className="p-3 rounded-xl bg-white dark:bg-card border border-black/5 dark:border-white/5 leading-relaxed italic text-ink dark:text-ink/85">
                  "{reviewingReport.message}"
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveReview} className="space-y-4">
              <div>
                <label className="block font-bold mb-1.5 text-ink dark:text-ink/85">Update Ticket Status</label>
                <Select
                  value={reviewStatus}
                  onChange={setReviewStatus}
                  options={REVIEW_STATUS_OPTIONS}
                  aria-label="Update Ticket Status"
                />
              </div>

              <div>
                <label htmlFor="report-admin-notes" className="block font-bold mb-1.5 text-ink dark:text-ink/85">
                  Administrative Resolution Notes
                </label>
                <textarea
                  id="report-admin-notes"
                  rows={3}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Enter resolution steps, staff notes, or remedies applied…"
                  className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-card p-3 text-xs text-ink dark:text-ink placeholder:text-stone-400 dark:placeholder:text-ink/60 outline-none focus:border-amber-700 dark:focus:border-brand focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={savingStatus}
                  onClick={() => setReviewingReport(null)}
                  className="flex-1 min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 py-2.5 font-bold text-ink-muted dark:text-ink/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStatus}
                  className="flex-1 min-h-[40px] rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] text-white dark:text-espresso-deep py-2.5 font-bold shadow-lg hover:brightness-110 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand"
                >
                  {savingStatus ? "Saving…" : "Save Resolution"}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
