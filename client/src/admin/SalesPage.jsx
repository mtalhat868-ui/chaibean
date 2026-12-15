import { useEffect, useState, useMemo } from "react";
import {
  TrendingUp,
  Calendar,
  Clock,
  Flame,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  Sparkles,
  ShieldCheck,
  Download,
} from "lucide-react";
import { getSales } from "./api";
import { exportToCsv } from "../lib/exportCsv";

/**
 * SalesMetricCard - Redesigned Financial Telemetry Card
 * 
 * Features:
 * - Professional spacing and padding (p-6)
 * - Large, crisp typography for Rupee amounts
 * - Dedicated icon container preventing overlap
 * - Rich café-inspired color palette without gaudy yellow
 */
function SalesMetricCard({ label, value, subtext, icon: Icon, accent = "bronze", badge, className = "" }) {
  const accentStyles = {
    bronze: {
      bar: "from-amber-700 via-stone-600 to-amber-900",
      iconBg: "bg-amber-700/10 text-amber-800 dark:text-brand dark:bg-brand/15",
      badge: "bg-amber-700/10 text-amber-800 dark:text-brand border-amber-700/20",
    },
    emerald: {
      bar: "from-emerald-700 via-teal-600 to-emerald-900",
      iconBg: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-500/15",
      badge: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 border-emerald-600/20",
    },
    blue: {
      bar: "from-sky-700 via-indigo-600 to-blue-900",
      iconBg: "bg-sky-600/10 text-sky-700 dark:text-sky-400 dark:bg-sky-500/15",
      badge: "bg-sky-600/10 text-sky-700 dark:text-sky-300 border-sky-600/20",
    },
    terracotta: {
      bar: "from-[#a0522d] via-[#8b4513] to-[#5c2e0b]",
      iconBg: "bg-[#8b4513]/10 text-[#8b4513] dark:text-[#d99b73] dark:bg-[#d99b73]/15",
      badge: "bg-[#8b4513]/10 text-[#8b4513] dark:text-[#d99b73] border-[#8b4513]/20",
    },
    orange: {
      bar: "from-amber-600 via-orange-600 to-amber-800",
      iconBg: "bg-orange-600/10 text-orange-700 dark:text-orange-400 dark:bg-orange-500/15",
      badge: "bg-orange-600/10 text-orange-700 dark:text-orange-300 border-orange-600/20",
    },
  };

  const style = accentStyles[accent] || accentStyles.bronze;

  return (
    <div className={`relative flex flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-card/88 p-4 sm:p-6 backdrop-blur-xl shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${className}`}>
      <div className={`absolute top-0 inset-x-0 h-1 bg-linear-to-r ${style.bar}`} />

      <div>
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div className="flex-1 min-w-0 pr-1 sm:pr-2">
            <span className="text-xs font-bold uppercase tracking-[0.06em] sm:tracking-[0.2em] text-ink-muted dark:text-stone-400 truncate block">
              {label}
            </span>
            {badge && (
              <span className={`mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider ${style.badge}`}>
                {badge}
              </span>
            )}
          </div>

          <div className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl shadow-sm ${style.iconBg}`}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="font-display text-[21px] sm:text-3xl font-extrabold tracking-tight text-ink dark:text-ink">
            {value}
          </div>
          {subtext && (
            <p className="mt-1 sm:mt-1.5 text-xs text-ink-muted dark:text-stone-400 leading-relaxed">
              {subtext}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SalesPage() {
  const [sales, setSales] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [chartPeriod, setChartPeriod] = useState("monthly"); // monthly | orders

  function loadSalesData() {
    setRefreshing(true);
    getSales()
      .then((data) => {
        setSales(data);
        setError("");
      })
      .catch((err) => {
        setError(err.message || "Failed to load sales analytics.");
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    getSales()
      .then((data) => {
        if (!active) return;
        setSales(data);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load sales analytics.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const trendData = useMemo(() => sales?.trend || [], [sales?.trend]);

  const maxSales = useMemo(() => {
    if (!trendData.length) return 1;
    return Math.max(...trendData.map((d) => d.sales), 1000);
  }, [trendData]);

  const maxOrders = useMemo(() => {
    if (!trendData.length) return 1;
    return Math.max(...trendData.map((d) => d.orders), 5);
  }, [trendData]);

  function handleExportCsv() {
    const columns = [
      { key: "month", label: "Month" },
      { key: "sales", label: "Gross Sales (Rs)" },
      { key: "orders", label: "Completed Orders Count" },
    ];
    exportToCsv("chaibean_monthly_sales", trendData, columns);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-700/15 text-[#c4956a] animate-pulse">
          <TrendingUp className="h-8 w-8" />
        </div>
        <p className="font-display text-xl font-bold">Computing Sales Analytics…</p>
        <p className="text-xs opacity-60">Auditing confirmed customer transactions from MongoDB</p>
      </div>
    );
  }

  if (error && !sales) {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-red-950/20 p-8 text-center backdrop-blur-xl">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h3 className="mt-3 font-display text-xl font-bold text-red-300">Sales Load Error</h3>
        <p className="mt-2 text-xs opacity-75">{error}</p>
        <button
          type="button"
          onClick={loadSalesData}
          className="mt-5 rounded-full bg-linear-to-r from-amber-800 to-amber-950 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110"
        >
          Try Again
        </button>
      </div>
    );
  }

  // Calculate highest revenue month in trend
  const peakMonth = trendData.length > 0
    ? [...trendData].sort((a, b) => b.sales - a.sales)[0]
    : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-brand">
              Revenue & Financial Telemetry
            </p>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              Live Audited
            </span>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink dark:text-ink">
            Sales Performance
          </h1>
          <p className="mt-1 text-xs opacity-65 leading-relaxed">
            Completed orders revenue only (excludes pending, confirmed, cancelled, rejected, and refunded orders).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={trendData.length === 0}
            aria-label="Export monthly sales to CSV"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-card/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm"
            title="Export monthly sales to CSV"
          >
            <Download className="h-3.5 w-3.5 text-amber-700 dark:text-brand" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={loadSalesData}
            disabled={refreshing}
            aria-label="Recalculate sales telemetry"
            className="flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/80 dark:bg-card/80 px-4 py-2.5 text-xs font-semibold backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-amber-700 dark:text-brand" : ""}`} />
            <span>{refreshing ? "Recalculating…" : "Recalculate Telemetry"}</span>
          </button>
        </div>
      </div>

      {/* 5 REDESIGNED SALES CARDS (Requirement 7) */}
      <div className="grid gap-3 sm:gap-5 grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {/* 1. Lifetime Sales */}
        <SalesMetricCard
          className="col-span-2 sm:col-span-1"
          label="Lifetime Sales"
          value={`Rs ${(sales?.lifetimeSales || 0).toLocaleString()}`}
          subtext="Total cumulative gross revenue"
          icon={TrendingUp}
          accent="emerald"
          badge="Verified"
        />

        {/* 2. Yearly Sales */}
        <SalesMetricCard
          label="Yearly Sales"
          value={`Rs ${(sales?.yearlySales || 0).toLocaleString()}`}
          subtext={`Calendar year ${new Date().getFullYear()}`}
          icon={Calendar}
          accent="blue"
        />

        {/* 3. Current Month Sales */}
        <SalesMetricCard
          label="Month Sales"
          value={`Rs ${(sales?.currentMonthSales || 0).toLocaleString()}`}
          subtext="Current active calendar month"
          icon={CalendarDays}
          accent="bronze"
          badge="Active"
        />

        {/* 4. Current Week Sales */}
        <SalesMetricCard
          label="Week Sales"
          value={`Rs ${(sales?.currentWeekSales || 0).toLocaleString()}`}
          subtext="Current rolling week (Mon-Sun)"
          icon={Clock}
          accent="terracotta"
        />

        {/* 5. Today's Sales */}
        <SalesMetricCard
          label="Today's Sales"
          value={`Rs ${(sales?.todaySales || 0).toLocaleString()}`}
          subtext="Midnight to present time"
          icon={Flame}
          accent="orange"
        />
      </div>

      {/* 
        REDESIGNED INCOME & SALES TRENDS VISUALIZATION (Requirement 7)
      */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-card/88 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-6 border-b border-black/5 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-brand">
                Visual Analytics
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Live MongoDB Trend
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink dark:text-ink">
              Overall Income & Order Trends
            </h2>
          </div>

          {/* Period Toggle */}
          <div className="flex w-full sm:w-auto rounded-full border border-black/10 dark:border-white/10 p-1 text-xs sm:text-xs font-semibold bg-black/2 dark:bg-white/2">
            <button
              type="button"
              onClick={() => setChartPeriod("monthly")}
              className={`flex-1 sm:flex-initial rounded-full px-3 sm:px-4 py-1.5 transition ${
                chartPeriod === "monthly"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              Monthly Revenue (PKR)
            </button>
            <button
              type="button"
              onClick={() => setChartPeriod("orders")}
              className={`flex-1 sm:flex-initial rounded-full px-3 sm:px-4 py-1.5 transition ${
                chartPeriod === "orders"
                  ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              Order Volume (Count)
            </button>
          </div>
        </div>

        {/* Chart Visualization Canvas with Y-Axis Milestones */}
        <div className="mt-8 overflow-x-auto">
          <div className="flex h-72 min-w-[420px] items-end justify-between gap-3 sm:gap-6 border-b border-black/10 dark:border-white/10 pb-4 px-2 sm:px-6">
            {trendData.map((item, idx) => {
              const value = chartPeriod === "monthly" ? item.sales : item.orders;
              const maxVal = chartPeriod === "monthly" ? maxSales : maxOrders;
              const heightPct = Math.max(10, Math.round((value / maxVal) * 100));
              const isCurrent = idx === trendData.length - 1;

              return (
                <div key={item.label} className="group relative flex flex-1 flex-col items-center gap-3">
                  <div className="relative flex h-56 w-full items-end justify-center">
                    {/* Tooltip on Hover */}
                    <div className="pointer-events-none absolute -top-12 opacity-0 group-hover:opacity-100 transition-all duration-200 rounded-2xl bg-stone-900/95 dark:bg-white/95 text-white dark:text-ink px-3.5 py-1.5 text-xs font-bold shadow-2xl z-30 whitespace-nowrap border border-white/10">
                      <p className="text-xs opacity-70 uppercase tracking-wider">{item.label} Total</p>
                      <p className="font-mono">
                        {chartPeriod === "monthly" ? `Rs ${item.sales.toLocaleString()}` : `${item.orders} Orders`}
                      </p>
                    </div>

                    {/* Bar Pillar */}
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-14 rounded-2xl transition-all duration-500 group-hover:brightness-125 ${
                        isCurrent
                          ? "bg-linear-to-t from-amber-900 via-amber-800 to-[#c4956a] shadow-[0_4px_20px_rgba(196,149,106,0.35)]"
                          : "bg-black/10 dark:bg-white/10 group-hover:bg-amber-800/40 dark:group-hover:bg-[#c4956a]/40"
                      }`}
                    />
                  </div>

                  <span
                    className={`text-xs font-bold ${
                      isCurrent ? "text-amber-800 dark:text-brand" : "opacity-60"
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Telemetry Footnote & Highlights */}
          <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs opacity-75 gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Audited from actual MongoDB customer orders · Excludes cancelled & pending</span>
            </div>

            {peakMonth && (
              <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-brand">
                <Sparkles className="h-4 w-4" />
                <span>Peak Period: {peakMonth.label} (Rs {peakMonth.sales.toLocaleString()})</span>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
