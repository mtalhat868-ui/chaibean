import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ShieldAlert,
  Activity,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  ChevronDown,
  ChevronUp,
  Download,
} from "lucide-react";
import { adminFetch } from "./api";
import { exportToCsv } from "../lib/exportCsv";

const CATEGORIES = ["all", "auth", "menu", "booking", "security"];

export default function LogsPage() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLogId, setExpandedLogId] = useState(null);

  function fetchLogs() {
    setRefreshing(true);
    return adminFetch(
      `/api/admin/logs?limit=100${
        selectedCategory !== "all" ? `&category=${selectedCategory}` : ""
      }`
    )
      .then((data) => {
        setLogs(data.logs || []);
        setStats(data.stats || null);
      })
      .catch((err) => {
        if (err.status === 401) {
          navigate("/admin/login", { replace: true });
        }
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    adminFetch(
      `/api/admin/logs?limit=100${
        selectedCategory !== "all" ? `&category=${selectedCategory}` : ""
      }`
    )
      .then((data) => {
        if (active) {
          setLogs(data.logs || []);
          setStats(data.stats || null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          if (err.status === 401) {
            navigate("/admin/login", { replace: true });
          }
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, navigate]);

  function handleRefresh() {
    fetchLogs();
  }

  const filteredLogs = useMemo(() => {
    let result = logs;
    if (selectedCategory !== "all") {
      result = result.filter((l) => l.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (l) =>
          l.message.toLowerCase().includes(q) ||
          l.type.toLowerCase().includes(q) ||
          l.ip.includes(q)
      );
    }
    return result;
  }, [logs, selectedCategory, searchQuery]);

  function handleExportCsv() {
    const columns = [
      {
        key: (l) => (l.timestamp ? new Date(l.timestamp).toISOString() : ""),
        label: "Timestamp",
      },
      { key: "category", label: "Category" },
      { key: "type", label: "Event Type" },
      { key: "severity", label: "Severity" },
      { key: "message", label: "Audit Message" },
      { key: "ip", label: "IP Address" },
    ];
    exportToCsv("chaibean_security_logs", filteredLogs, columns);
  }

  function getSeverityBadge(severity) {
    switch (severity) {
      case "danger":
        return {
          bg: "border-red-500/30 bg-red-950/30 text-red-400",
          icon: ShieldAlert,
        };
      case "warning":
        return {
          bg: "border-amber-500/30 bg-amber-950/30 text-amber-400",
          icon: AlertTriangle,
        };
      case "success":
        return {
          bg: "border-emerald-500/30 bg-emerald-950/30 text-emerald-400",
          icon: CheckCircle2,
        };
      default:
        return {
          bg: "border-amber-900/10 dark:border-white/10 bg-black/5 dark:bg-white/5 text-stone-600 dark:text-[#ede8df]/70",
          icon: Activity,
        };
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-[#d4a24a]">
          <ShieldCheck className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base text-stone-900 dark:text-[#fcf9f5]">Accessing Security Telemetry…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-amber-600 dark:bg-[#d4a24a]" />
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700 dark:text-[#d4a24a]">
              Audit Telemetry
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-stone-900 dark:text-[#fcf9f5] sm:text-4xl">
            Security & Audit Logs
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65">
            Real-time event stream tracking logins, table updates, and catalog operations without
            exposing secrets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="flex items-center gap-1.5 rounded-full border border-amber-900/15 dark:border-white/10 bg-white/80 dark:bg-[#16100b] px-4 py-2 text-xs font-medium text-stone-800 dark:text-[#ede8df] transition hover:border-amber-600 dark:hover:border-[#d4a24a]/40 hover:text-amber-700 dark:hover:text-[#d4a24a] disabled:opacity-50 shadow-sm"
            title="Export audit logs to CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-full border border-amber-900/15 dark:border-white/10 bg-white/80 dark:bg-[#16100b] px-4 py-2 text-xs font-medium text-stone-800 dark:text-[#ede8df] transition hover:border-amber-600 dark:hover:border-[#d4a24a]/40 hover:text-amber-700 dark:hover:text-[#d4a24a] disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-600 dark:text-[#d4a24a]" : ""}`} />
            <span>{refreshing ? "Refreshing Stream…" : "Refresh Stream"}</span>
          </button>
        </div>
      </div>

      {/* Security Stat Cards */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-amber-900/10 dark:border-[#d4a24a]/20 bg-white/80 dark:bg-[#150f0b] p-5 shadow-sm">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-[#d4a24a]">
              24h Total Telemetry
            </span>
            <p className="mt-2 font-display text-3xl font-bold text-stone-900 dark:text-[#fcf9f5]">
              {stats.totalEventsPast24h}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-[#ede8df]/50">Recorded system & admin events</p>
          </div>

          <div className="rounded-3xl border border-amber-900/10 dark:border-[#d4a24a]/20 bg-white/80 dark:bg-[#150f0b] p-5 shadow-sm">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Verified Logins
            </span>
            <p className="mt-2 font-display text-3xl font-bold text-stone-900 dark:text-[#fcf9f5]">
              {stats.successfulLogins}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-[#ede8df]/50">Cryptographically verified sessions</p>
          </div>

          <div className="rounded-3xl border border-amber-900/10 dark:border-[#d4a24a]/20 bg-white/80 dark:bg-[#150f0b] p-5 shadow-sm">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Failed Attempts
            </span>
            <p className="mt-2 font-display text-3xl font-bold text-stone-900 dark:text-[#fcf9f5]">
              {stats.failedLogins}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-[#ede8df]/50">Rejected & rate-limited events</p>
          </div>

          <div className="rounded-3xl border border-amber-900/10 dark:border-[#d4a24a]/20 bg-white/80 dark:bg-[#150f0b] p-5 shadow-sm">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-[#d4a24a]">
              Admin Operations
            </span>
            <p className="mt-2 font-display text-3xl font-bold text-stone-900 dark:text-[#fcf9f5]">
              {stats.menuChanges + stats.bookingUpdates}
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-[#ede8df]/50">Menu edits & booking updates</p>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between rounded-3xl border border-amber-900/10 dark:border-[#d4a24a]/20 bg-white/85 dark:bg-[#150f0b] p-4 shadow-sm backdrop-blur-xl">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                selectedCategory === cat
                  ? "bg-gradient-to-r from-amber-700 to-amber-900 dark:bg-[#d4a24a] text-white dark:text-[#180f08]"
                  : "text-stone-600 dark:text-[#ede8df]/70 hover:bg-black/5 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              {cat === "all" ? "All Telemetry" : cat}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-[#ede8df]/40" />
          <input
            type="text"
            placeholder="Search log message, IP, or type…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-64 rounded-full border border-amber-900/15 dark:border-white/10 bg-white dark:bg-[#0e0a07] py-2 pl-9 pr-4 text-xs text-stone-900 dark:text-[#fcf9f5] placeholder-stone-400 dark:placeholder-[#ede8df]/30 outline-none transition focus:border-amber-700 dark:focus:border-[#d4a24a] shadow-sm"
          />
        </div>
      </div>

      {/* Logs Stream */}
      {filteredLogs.length === 0 ? (
        <div className="rounded-3xl border border-black/5 dark:border-white/5 bg-white/80 dark:bg-[#140e09] py-16 text-center">
          <Terminal className="mx-auto h-12 w-12 text-amber-600/30 dark:text-[#d4a24a]/30" />
          <h3 className="mt-3 font-display text-lg font-semibold text-stone-900 dark:text-[#fcf9f5]">
            No Telemetry Events Found
          </h3>
          <p className="mt-1 text-xs text-stone-500 dark:text-[#ede8df]/55">
            {searchQuery
              ? `No logs match "${searchQuery}".`
              : "No audit events currently stored in memory."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((log) => {
            const badge = getSeverityBadge(log.severity);
            const isExpanded = expandedLogId === log.id;
            const hasDetails = log.details && Object.keys(log.details).length > 0;

            return (
              <div
                key={log.id}
                className="overflow-hidden rounded-2xl border border-amber-900/10 dark:border-white/5 bg-white/80 dark:bg-[#140e09] transition-all hover:border-amber-500/30 dark:hover:border-[#d4a24a]/30 hover:bg-white dark:hover:bg-[#18110b] shadow-sm"
              >
                <div
                  onClick={() => hasDetails && setExpandedLogId(isExpanded ? null : log.id)}
                  className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                    hasDetails ? "cursor-pointer" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${badge.bg}`}
                    >
                      <badge.icon className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-[#d4a24a]">
                          {log.type}
                        </span>
                        <span className="text-[10px] text-stone-400 dark:text-[#ede8df]/40 font-mono">
                          IP: {log.ip}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-stone-900 dark:text-[#fcf9f5] leading-relaxed">
                        {log.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <span className="text-[11px] text-stone-500 dark:text-[#ede8df]/45 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}{" "}
                      · {new Date(log.timestamp).toLocaleDateString()}
                    </span>
                    {hasDetails && (
                      <span className="text-stone-400 dark:text-[#ede8df]/40">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Expanded Details JSON */}
                {isExpanded && hasDetails && (
                  <div className="border-t border-black/5 dark:border-white/5 bg-stone-50 dark:bg-[#0a0705] p-4 text-[11px] font-mono text-amber-900 dark:text-[#d4a24a]/90">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 dark:text-[#ede8df]/40 block mb-1">
                      Event Metadata (Sanitized)
                    </span>
                    <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
