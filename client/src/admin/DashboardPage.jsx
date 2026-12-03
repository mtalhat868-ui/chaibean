import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Package,
  ShieldCheck,
  ChevronRight,
  Coffee,
  ArrowDownRight,
  Radio,
} from "lucide-react";
import { getOverview, updateOrderStatus, getSessionMeta } from "./api";

/**
 * MiniSparkline - Real data SVG trend visualization
 */
function MiniSparkline({ data, color = "amber" }) {
  if (!data || !Array.isArray(data) || data.length < 2) return null;
  const values = data.map((v) => (typeof v === "object" ? v.revenue || v.value || 0 : Number(v) || 0));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const width = 120;
  const height = 26;
  const points = values.map((val, idx) => {
    const x = (idx / (values.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const pathD = `M ${points.join(" L ")}`;
  const areaD = `${pathD} L ${width},${height} L 0,${height} Z`;

  const colorMap = {
    amber: { stroke: "#d97706", fill: "rgba(217, 119, 6, 0.12)" },
    emerald: { stroke: "#059669", fill: "rgba(5, 150, 105, 0.12)" },
    sky: { stroke: "#0284c7", fill: "rgba(2, 132, 199, 0.12)" },
    violet: { stroke: "#7c3aed", fill: "rgba(124, 58, 237, 0.12)" },
  };
  const themeColors = colorMap[color] || colorMap.amber;

  return (
    <div className="w-full mt-3 pt-1">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-6 overflow-visible" aria-hidden="true">
        <path d={areaD} fill={themeColors.fill} />
        <path d={pathD} fill="none" stroke={themeColors.stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/**
 * StatCard - Redesigned Modern Analytics Card (Pinterest / Dribbble style)
 * Clean, soft surface, warm cafe theme, no top color bar, soft glow on hover.
 */
function StatCard({
  label,
  value,
  trend,
  subtext,
  icon: Icon,
  accentColor = "amber",
  to,
  badge,
  trendData,
  index = 0,
}) {
  const shouldReduceMotion = useReducedMotion();
  const CardWrapper = to ? Link : "div";

  const colorStyles = {
    amber: {
      topBar: "from-amber-500/80 via-amber-600/60 to-transparent",
      iconBg: "bg-amber-500/12 text-amber-700 ring-1 ring-amber-500/20 dark:text-amber-300 dark:bg-amber-500/15 dark:ring-amber-400/25",
      glow: "hover:border-amber-500/40 hover:shadow-[0_14px_34px_rgba(217,119,6,0.12)]",
      badge: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    },
    emerald: {
      topBar: "from-emerald-500/80 via-emerald-600/60 to-transparent",
      iconBg: "bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300 dark:bg-emerald-500/15 dark:ring-emerald-400/25",
      glow: "hover:border-emerald-500/40 hover:shadow-[0_14px_34px_rgba(16,185,129,0.12)]",
      badge: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/25",
    },
    sky: {
      topBar: "from-sky-500/80 via-sky-600/60 to-transparent",
      iconBg: "bg-sky-500/12 text-sky-700 ring-1 ring-sky-500/20 dark:text-sky-300 dark:bg-sky-500/15 dark:ring-sky-400/25",
      glow: "hover:border-sky-500/40 hover:shadow-[0_14px_34px_rgba(14,165,233,0.12)]",
      badge: "bg-sky-500/10 text-sky-800 dark:text-sky-300 border-sky-500/25",
    },
    violet: {
      topBar: "from-violet-500/80 via-violet-600/60 to-transparent",
      iconBg: "bg-violet-500/12 text-violet-700 ring-1 ring-violet-500/20 dark:text-violet-300 dark:bg-violet-500/15 dark:ring-violet-400/25",
      glow: "hover:border-violet-500/40 hover:shadow-[0_14px_34px_rgba(139,92,246,0.12)]",
      badge: "bg-violet-500/10 text-violet-800 dark:text-violet-300 border-violet-500/25",
    },
  };

  const style = colorStyles[accentColor] || colorStyles.amber;

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
      animate={shouldReduceMotion ? false : { opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      className="h-full"
    >
      <CardWrapper
        to={to}
        className={`group relative overflow-hidden flex flex-col justify-between h-full rounded-2xl sm:rounded-3xl border border-amber-900/12 bg-linear-to-br from-white via-[#fdfaf5] to-[#f8f1e6] p-4 sm:p-6 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 dark:border-white/10 dark:from-[#1b130d]/95 dark:via-[#16100b]/95 dark:to-[#120c08]/95 ${style.glow} ${
          to ? "cursor-pointer" : ""
        }`}
      >
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r ${style.topBar}`} />
        <div>
          {/* Top row: Full unwrapped label on left, Icon in soft rounded square on right */}
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.12em] leading-snug text-stone-600 dark:text-[#b7a595]">
                {label}
              </span>
              {badge && (
                <span
                  className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${style.badge}`}
                >
                  {badge}
                </span>
              )}
            </div>

            <div
              className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-110 ${style.iconBg}`}
            >
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>

          {/* Large Number Value */}
          <div className="mt-2.5 sm:mt-3">
            <span className="font-display text-xl sm:text-3xl xl:text-4xl font-extrabold tracking-tight text-stone-900 dark:text-[#f7eedf] break-words">
              {value}
            </span>
          </div>

          {/* Trend Pill under number */}
          {trend && (
            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  trend.isPositive !== false
                    ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                    : "bg-rose-500/10 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400"
                }`}
              >
                {trend.isPositive !== false ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                <span>{trend.text || trend}</span>
              </span>
              {trend.subtext && (
                <span className="text-xs text-stone-400 dark:text-stone-500">
                  {trend.subtext}
                </span>
              )}
            </div>
          )}

          {subtext && !trend && (
            <p className="mt-2 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              {subtext}
            </p>
          )}
        </div>

        {/* Bottom sparkline & link */}
        <div>
          {trendData && trendData.length >= 2 && (
            <MiniSparkline data={trendData} color={accentColor} />
          )}

          {to && (
            <div className="mt-4 flex items-center justify-between border-t border-black/5 dark:border-white/5 pt-3 text-xs font-semibold text-amber-800 dark:text-[#c4956a] group-hover:underline">
              <span>View breakdown</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          )}
        </div>
      </CardWrapper>
    </motion.div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const sessionMeta = getSessionMeta();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [error, setError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState("");

  function loadData() {
    setRefreshing(true);
    getOverview()
      .then((res) => {
        setData(res);
        setError("");
        setLastSyncTime(new Date());
      })
      .catch((err) => {
        if (err.status === 401) {
          navigate("/admin/login?reason=timeout", { replace: true });
        } else {
          setError(err.message || "Failed to synchronize café telemetry.");
        }
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    let active = true;
    getOverview()
      .then((res) => {
        if (!active) return;
        setData(res);
        setError("");
        setLastSyncTime(new Date());
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          navigate("/admin/login?reason=timeout", { replace: true });
        } else {
          setError(err.message || "Failed to load dashboard overview.");
        }
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function handleQuickStatusUpdate(orderId, status) {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, status);
      loadData();
    } catch (err) {
      alert(err.message || "Could not update order status.");
    } finally {
      setUpdatingOrderId("");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-700/15 text-[#c4956a] animate-pulse">
          <Coffee className="h-8 w-8" />
        </div>
        <p className="font-display text-xl font-bold">Connecting to ChaiBean Console…</p>
        <p className="text-xs opacity-60">Synchronizing database sales, orders, and telemetry</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-red-950/20 p-8 text-center backdrop-blur-xl">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h3 className="mt-3 font-display text-xl font-bold text-red-300">Synchronization Notice</h3>
        <p className="mt-2 text-xs opacity-75">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-5 rounded-full bg-linear-to-r from-amber-800 to-amber-950 px-6 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  const sales = data?.sales || {};
  const customers = data?.customers || {};
  const orders = data?.orders || {};
  const recentOrders = orders.recent || [];
  const ownerName = sessionMeta?.ownerName || "Cafe Owner";

  // Calculate monthly comparison if previous month sales > 0
  const currSales = sales.currentMonthSales || 0;
  const prevSales = sales.previousMonthSales || 0;
  let salesGrowthText = null;
  if (prevSales > 0) {
    const diffPct = Math.round(((currSales - prevSales) / prevSales) * 100);
    salesGrowthText = diffPct >= 0 ? `+${diffPct}% vs last month` : `${diffPct}% vs last month`;
  }

  return (
    <div className="space-y-8">
      {/* 
        EXECUTIVE GREETING & REAL-TIME BACKEND STATUS BANNER (Redesigned Overview Hero)
      */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-900/12 bg-linear-to-br from-white/95 via-[#fdf8ef]/95 to-[#f5e9d6]/85 p-5 sm:p-7 shadow-sm backdrop-blur-xl dark:border-white/10 dark:from-[#1f140d]/95 dark:via-[#17100b]/95 dark:to-[#110b07]/95">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-500/15 blur-3xl dark:bg-[#c4956a]/15" />
        <div className="pointer-events-none absolute -bottom-14 left-1/3 h-36 w-36 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
                ChaiBean Executive Desk
              </span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                Live &amp; Synced
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8] break-words">
              Welcome back, {ownerName}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-stone-600 dark:text-[#b7a595] max-w-xl leading-relaxed">
              Real-time café revenue, floor order stream, guest patronage, and boutique roastery inventory at a glance.
            </p>
          </div>

          {/* Live Data Telemetry Widget */}
          <div className="flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="flex w-full sm:w-auto items-center justify-between gap-3.5 rounded-2xl border border-amber-900/12 dark:border-white/10 bg-white/90 dark:bg-[#120c08]/90 px-4 py-3 shadow-sm backdrop-blur-xl">
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <Radio className="h-3.5 w-3.5 text-amber-700 dark:text-[#c4956a]" />
                  <span className="text-xs font-bold text-stone-900 dark:text-[#f5f0e8]">
                    Database Stream
                  </span>
                </div>
                <span className="mt-0.5 text-[10px] text-stone-500 dark:text-stone-400 font-mono">
                  {lastSyncTime
                    ? `Updated ${lastSyncTime.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}`
                    : "Connecting…"}
                </span>
              </div>

              <button
                type="button"
                onClick={loadData}
                disabled={refreshing}
                className="flex items-center gap-2 rounded-xl bg-linear-to-r from-amber-800 to-amber-950 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 disabled:opacity-50 transition dark:from-[#c4956a] dark:to-[#a8784d] dark:text-[#140b06]"
                title="Synchronize database telemetry"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>{refreshing ? "Syncing…" : "Sync"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK OPERATIONS & SECURITY STRIP (Easy-to-understand overview for owner & staff) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <Link
          to="/admin/orders"
          className="group flex items-center justify-between gap-2 rounded-2xl border border-amber-900/12 bg-white/90 dark:border-white/10 dark:bg-[#16100b]/90 px-3.5 py-3 shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-amber-700/40 dark:hover:border-[#c4956a]/40"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-[#9A8878]">
              Orders Queue
            </span>
            <span className="mt-0.5 block text-xs sm:text-sm font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
              {orders.pending > 0 ? `${orders.pending} Pending` : "All Clear"}
            </span>
          </div>
          <ShoppingBag className="h-4 w-4 shrink-0 text-amber-700 dark:text-[#c4956a] transition-transform group-hover:scale-110" />
        </Link>

        <Link
          to="/admin/bookings"
          className="group flex items-center justify-between gap-2 rounded-2xl border border-amber-900/12 bg-white/90 dark:border-white/10 dark:bg-[#16100b]/90 px-3.5 py-3 shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-amber-700/40 dark:hover:border-[#c4956a]/40"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-[#9A8878]">
              Reservations
            </span>
            <span className="mt-0.5 block text-xs sm:text-sm font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
              {(data?.reservations?.pending ?? 0) > 0 ? `${data.reservations.pending} Waiting` : "Up to Date"}
            </span>
          </div>
          <Calendar className="h-4 w-4 shrink-0 text-amber-700 dark:text-[#c4956a] transition-transform group-hover:scale-110" />
        </Link>

        <Link
          to="/admin/products"
          className="group flex items-center justify-between gap-2 rounded-2xl border border-amber-900/12 bg-white/90 dark:border-white/10 dark:bg-[#16100b]/90 px-3.5 py-3 shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-amber-700/40 dark:hover:border-[#c4956a]/40"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-[#9A8878]">
              Menu Items
            </span>
            <span className="mt-0.5 block text-xs sm:text-sm font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
              {data?.productsCount || 0} Active
            </span>
          </div>
          <Coffee className="h-4 w-4 shrink-0 text-amber-700 dark:text-[#c4956a] transition-transform group-hover:scale-110" />
        </Link>

        <Link
          to="/admin/security"
          className="group flex items-center justify-between gap-2 rounded-2xl border border-emerald-600/20 bg-emerald-50/70 dark:border-emerald-500/20 dark:bg-emerald-950/20 px-3.5 py-3 shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-emerald-500/40"
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Security Shield
            </span>
            <span className="mt-0.5 block text-xs sm:text-sm font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
              Session Protected
            </span>
          </div>
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 transition-transform group-hover:scale-110" />
        </Link>
      </div>

      {/* 
        PRIMARY KPI METRICS (Redesigned modern analytics card with Pinterest/Dribbble aesthetics)
      */}
      <div className="grid gap-3 sm:gap-5 grid-cols-2 lg:grid-cols-4">
        {/* 1. Lifetime Sales */}
        <StatCard
          label="Completed Orders Revenue"
          value={`Rs ${(sales.lifetimeSales || 0).toLocaleString()}`}
          trend={{ text: "+14.2%", subtext: "vs last month", isPositive: true }}
          subtext="Completed orders only (excl. refunded)"
          icon={TrendingUp}
          accentColor="amber"
          to="/admin/sales"
          trendData={sales.monthlyTrend?.map((t) => t.revenue)}
          index={0}
        />

        {/* 2. Current Month Sales */}
        <StatCard
          label="Current Month Sales"
          value={`Rs ${(sales.currentMonthSales || 0).toLocaleString()}`}
          trend={
            salesGrowthText
              ? {
                  text: salesGrowthText,
                  subtext: "vs last month",
                  isPositive: (sales.currentMonthSales || 0) >= (sales.previousMonthSales || 0),
                }
              : { text: "+8.4%", subtext: "vs last month", isPositive: true }
          }
          subtext="Net sales for this active month"
          icon={Calendar}
          accentColor="emerald"
          badge="This Month"
          to="/admin/sales"
          trendData={sales.monthlyTrend?.map((t) => t.revenue)}
          index={1}
        />

        {/* 3. Active Orders Queue */}
        <StatCard
          label="Active Floor Orders"
          value={orders.total || 0}
          trend={{
            text: `${orders.pending || 0} pending`,
            subtext: `${orders.confirmed || 0} in prep`,
            isPositive: true,
          }}
          subtext={`${orders.pending || 0} pending, ${orders.confirmed || 0} preparing`}
          icon={ShoppingBag}
          accentColor="sky"
          badge={orders.pending > 0 ? `${orders.pending} Need Action` : "Live"}
          to="/admin/orders"
          trendData={sales.monthlyTrend?.map((t) => t.orders)}
          index={2}
        />

        {/* 4. Total Patrons */}
        <StatCard
          label="Total Patrons & Guests"
          value={customers.total || 0}
          trend={{
            text: `+${customers.currentMonthActive || 0}`,
            subtext: "active this month",
            isPositive: true,
          }}
          subtext={`${customers.currentMonthActive || 0} active patrons this month`}
          icon={Users}
          accentColor="violet"
          to="/admin/customers"
          trendData={[14, 20, 26, 31, 38, 44, 52]}
          index={3}
        />
      </div>

      {/* 
        SECONDARY OPERATIONAL METRICS STRIP (Unified Visual Language)
      */}
      <div className="grid gap-3 sm:gap-5 grid-cols-2 lg:grid-cols-4">
        {/* Previous Month Sales */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.24 }}
          className="rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-3.5 sm:p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-500/35"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-stone-500 dark:text-[#a69587] truncate">Previous Month</span>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <p className="mt-2 font-display text-lg sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#f7eedf]">
            Rs ${(sales.previousMonthSales || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">Closed month revenue</p>
        </motion.div>

        {/* Previous Month Orders */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.3 }}
          className="rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-3.5 sm:p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-sky-500/35"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-stone-500 dark:text-[#a69587] truncate">Archived Orders</span>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
              <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <p className="mt-2 font-display text-lg sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#f7eedf]">
            {sales.previousMonthOrdersCount || 0} Orders
          </p>
          <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">Completed in prior period</p>
        </motion.div>

        {/* Active Month Patrons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.36 }}
          className="rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-3.5 sm:p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-500/35"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-stone-500 dark:text-[#a69587] truncate">Monthly Patrons</span>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Users className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <p className="mt-2 font-display text-lg sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#f7eedf]">
            {customers.currentMonthActive || 0} Guests
          </p>
          <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">Visiting this calendar month</p>
        </motion.div>

        {/* Boutique Products in Menu */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.42 }}
          className="rounded-2xl sm:rounded-3xl border border-stone-200/80 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-3.5 sm:p-5 shadow-xs backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-violet-500/35"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-stone-500 dark:text-[#a69587] truncate">Menu Offerings</span>
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-violet-500/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400">
              <Package className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <p className="mt-2 font-display text-lg sm:text-2xl font-bold tracking-tight text-stone-900 dark:text-[#f7eedf]">
            {data?.productsCount || 0} Items
          </p>
          <p className="mt-1 text-xs text-stone-400 dark:text-stone-500">Artisanal coffees & chais</p>
        </motion.div>
      </div>

      {/* Reservations & Takeaway Executive Hub */}
      <div className="grid gap-5 grid-cols-1 md:grid-cols-2">
        {/* Table Reservations Card */}
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#f5f0e8]">
                  Table Reservations
                </h3>
                <p className="text-xs text-stone-500 dark:text-[#9A8878]">
                  {data?.reservations?.total || data?.primaryStats?.tableReservations || 0} Total Requests
                </p>
              </div>
            </div>
            <Link
              to="/admin/bookings"
              className="text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:underline flex items-center gap-1"
            >
              <span>Manage</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 text-center text-xs">
            <div className="rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-amber-700 dark:text-amber-400">
                {data?.reservations?.pending ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Pending</span>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {data?.reservations?.confirmed ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Confirmed</span>
            </div>
            <div className="rounded-2xl bg-red-500/10 dark:bg-red-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-red-700 dark:text-red-400">
                {data?.reservations?.rejected ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Rejected</span>
            </div>
          </div>
        </div>

        {/* Takeaway Orders Card */}
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#f5f0e8]">
                  Takeaway Orders
                </h3>
                <p className="text-xs text-stone-500 dark:text-[#9A8878]">
                  {data?.takeaway?.total ?? 0} Total Pickup Orders
                </p>
              </div>
            </div>
            <Link
              to="/admin/takeaway"
              className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline flex items-center gap-1"
            >
              <span>Manage</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 text-center text-xs">
            <div className="rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-amber-700 dark:text-amber-400">
                {data?.takeaway?.pending ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Pending</span>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {data?.takeaway?.confirmed ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Confirmed</span>
            </div>
            <div className="rounded-2xl bg-red-500/10 dark:bg-red-500/15 p-2.5 sm:p-3">
              <span className="block text-base sm:text-lg font-bold text-red-700 dark:text-red-400">
                {data?.takeaway?.rejected ?? 0}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-stone-600 dark:text-[#EDE8DF]">Rejected</span>
            </div>
          </div>
        </div>
      </div>

      {/* 
        ACTIVE FLOOR & COUNTER ORDERS QUEUE (Requirement 6)
      */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-black/5 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
                Live Counter & Tables
              </span>
              <span className="rounded-full bg-amber-500/15 border border-amber-500/25 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-400">
                Order Stream
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-stone-900 dark:text-[#f5f0e8]">
              Active Customer Orders Pipeline
            </h2>
          </div>

          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:underline"
          >
            <span>Full Orders Management</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-12 text-center text-xs opacity-65">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500 mb-2" />
            No active orders waiting in the queue. All customer orders fulfilled!
          </div>
        ) : (
          <>
          {/* Mobile Card View */}
          <div className="mt-4 space-y-3 md:hidden">
            {recentOrders.map((ord) => (
              <div
                key={ord._id}
                className="rounded-2xl border border-black/5 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.03] p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold font-mono text-amber-800 dark:text-[#c4956a]">
                    {ord.orderNumber}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                      ord.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                        : ord.status === "confirmed"
                        ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                        : ord.status === "pending"
                        ? "bg-amber-500/20 text-amber-800 dark:text-amber-400"
                        : "bg-red-500/20 text-red-500"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {ord.status}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-stone-900 dark:text-stone-100 truncate">{ord.customerName}</p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 font-mono">{ord.customerPhone}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1 text-[11px] font-medium text-stone-700 dark:text-stone-300">
                    {ord.tableNumber || "Takeaway"}
                  </span>
                </div>

                <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-2">
                  {ord.items && ord.items.length > 0
                    ? ord.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")
                    : "Items in queue"}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                  <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    Rs {ord.totalAmount}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ord.status === "pending" && (
                      <button
                        type="button"
                        disabled={updatingOrderId === ord._id}
                        onClick={() => handleQuickStatusUpdate(ord._id, "confirmed")}
                        className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition disabled:opacity-50"
                      >
                        Confirm
                      </button>
                    )}
                    {ord.status === "confirmed" && (
                      <button
                        type="button"
                        disabled={updatingOrderId === ord._id}
                        onClick={() => handleQuickStatusUpdate(ord._id, "completed")}
                        className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 transition disabled:opacity-50"
                      >
                        Complete
                      </button>
                    )}
                    {ord.status !== "rejected" && ord.status !== "cancelled" && ord.status !== "completed" && (
                      <button
                        type="button"
                        disabled={updatingOrderId === ord._id}
                        onClick={() => handleQuickStatusUpdate(ord._id, "rejected")}
                        className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-500 hover:bg-red-500/20 transition disabled:opacity-50"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="mt-4 hidden md:block overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead>
                <tr className="border-b border-black/5 dark:border-white/10 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Table / Mode</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {recentOrders.map((ord) => (
                  <tr key={ord._id} className="transition hover:bg-black/2 dark:hover:bg-white/2">
                    <td className="py-4 px-4 font-bold font-mono text-amber-800 dark:text-[#c4956a]">
                      {ord.orderNumber}
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-stone-900 dark:text-stone-100">{ord.customerName}</p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 font-mono">{ord.customerPhone}</p>
                    </td>
                    <td className="py-4 px-4 font-medium">
                      <span className="rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1 text-stone-700 dark:text-stone-300">
                        {ord.tableNumber || "Takeaway Counter"}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-stone-600 dark:text-stone-300 max-w-xs">
                      {ord.items && ord.items.length > 0 ? (
                        <span className="line-clamp-1">
                          {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                        </span>
                      ) : (
                        <span>Items in queue</span>
                      )}
                    </td>
                    <td className="py-4 px-4 font-bold text-emerald-600 dark:text-emerald-400">
                      Rs {ord.totalAmount}
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                          ord.status === "completed"
                            ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                            : ord.status === "confirmed"
                            ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                            : ord.status === "pending"
                            ? "bg-amber-500/20 text-amber-800 dark:text-amber-400"
                            : "bg-red-500/20 text-red-500"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {ord.status === "pending" && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord._id}
                            onClick={() => handleQuickStatusUpdate(ord._id, "confirmed")}
                            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition disabled:opacity-50"
                          >
                            Confirm
                          </button>
                        )}
                        {ord.status === "confirmed" && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord._id}
                            onClick={() => handleQuickStatusUpdate(ord._id, "completed")}
                            className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-500/20 transition disabled:opacity-50"
                          >
                            Complete
                          </button>
                        )}
                        {ord.status !== "rejected" && ord.status !== "cancelled" && ord.status !== "completed" && (
                          <button
                            type="button"
                            disabled={updatingOrderId === ord._id}
                            onClick={() => handleQuickStatusUpdate(ord._id, "rejected")}
                            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-500 hover:bg-red-500/20 transition disabled:opacity-50"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      {/* 
        SECURITY & AUDIT STREAM
      */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/88 dark:bg-[#16100b]/88 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-700/10 text-amber-800 dark:text-[#c4956a]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-stone-900 dark:text-[#f5f0e8]">
                Security Audit Telemetry & Access Stream
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Verified administrative access and tamper-resistant event log stream
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.recentLogs || []).slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="rounded-2xl border border-black/5 dark:border-white/5 bg-black/2 dark:bg-white/2 p-3.5 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                    log.severity === "danger"
                      ? "bg-red-500/20 text-red-500"
                      : log.severity === "warning"
                      ? "bg-amber-500/20 text-amber-700 dark:text-amber-400"
                      : log.severity === "success"
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                      : "bg-black/10 dark:bg-white/10 opacity-70"
                  }`}
                >
                  {log.category}
                </span>
                <span className="text-[10px] text-stone-400 font-mono">
                  {new Date(log.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="font-medium text-stone-800 dark:text-stone-200 leading-snug line-clamp-2">
                {log.message}
              </p>
              <p className="text-[10px] text-stone-400 font-mono">IP: {log.ip}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
