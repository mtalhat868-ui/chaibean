import { useEffect, useState, useRef } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  TrendingUp,
  Package,
  Users,
  ShoppingBag,
  MessageSquareWarning,
  RotateCcw,
  Percent,
  LogOut,
  ExternalLink,
  Menu as MenuIcon,
  X,
  Search,
  Bell,
  CheckCircle2,
  Sun,
  Moon,
  Camera,
  Calendar,
  ShieldCheck,
  Key,
  CheckCheck,
  CalendarClock,
  Coffee,
} from "lucide-react";
import { adminLogout, getToken, getSessionMeta, verifyAdminSession, renewAdminSession, searchAll, getOverview, getAdminProfile, checkBackendHealth } from "./api";
import { AdminDataProvider } from "./AdminDataContext";
import { useAdminData, formatRelativeTime, formatExactDateTime } from "./adminDataHooks";
import CoffeeBeansCanvas from "./CoffeeBeansCanvas";
import OwnerProfileModal from "./OwnerProfileModal";
import ChangePasswordModal from "./ChangePasswordModal";
import { getInitialDashboardTheme, setSessionTheme } from "./theme";
import { ToastContainer } from "../components/ui/Toast";
import OwnerAvatar from "../components/ui/OwnerAvatar";

const LOGO_SRC = `${import.meta.env.BASE_URL}chaibean-logo.svg`;

// Built-in authentic ChaiBean emblem fallback (matching website navbar)
function BeanEmblem() {
  return (
    <svg viewBox="0 0 48 48" fill="none" className="h-full w-full p-1" role="img" aria-label="ChaiBean Emblem">
      <g transform="rotate(-30 22 27)">
        <ellipse cx="22" cy="27" rx="13" ry="9.5" fill="#4a2616" stroke="#2a130a" strokeWidth="1.2" />
        <path
          d="M10.5 27 C16 23.5 19 30.5 22 27 C25 23.5 28 30.5 33.5 27"
          stroke="#e9c9a3"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M31 21 C31 11 37 6.5 44 6 C44.5 13 40.5 20 31 21 Z"
        fill="#5f8f3e"
        stroke="#3d6226"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M33 19 C36 15.5 39 12 42 8.5" stroke="#d8ecc3" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

// Grouped navigation for clear operations hierarchy
const OPERATIONS_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, badge: null, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "Live", end: false },
  { to: "/admin/takeaway", label: "Takeaway Orders", icon: ShoppingBag, badge: null, end: false },
  { to: "/admin/bookings", label: "Table Bookings", icon: Calendar, badge: null, end: false },
  { to: "/admin/sales", label: "Sales Analytics", icon: TrendingUp, badge: null, end: false },
];

const CATALOGUE_NAV = [
  { to: "/admin/products", label: "Menu & Products", icon: Package, badge: null, end: false },
  { to: "/admin/discounts", label: "Promo Discounts", icon: Percent, badge: "Promo", end: false },
];

const PATRON_NAV = [
  { to: "/admin/customers", label: "Patrons Directory", icon: Users, badge: null, end: false },
  { to: "/admin/reports", label: "Customer Feedback", icon: MessageSquareWarning, badge: null, end: false },
  { to: "/admin/returns", label: "Returns & Refunds", icon: RotateCcw, badge: null, end: false },
];

const SECURITY_NAV = [
  { to: "/admin/security", label: "Account & Security", icon: Key, badge: null, end: false },
  { to: "/admin/logs", label: "Security & Audit Logs", icon: ShieldCheck, badge: null, end: false },
];

function NotificationBellPanel({ isDark, notifRef, notificationsOpen, setNotificationsOpen }) {
  const navigate = useNavigate();
  const dataCtx = useAdminData();
  const notifications = dataCtx?.notifications || [];
  const unreadCount = dataCtx?.unreadCount || 0;
  const sseConnected = dataCtx?.sseConnected || false;
  const nowTick = dataCtx?.nowTick ?? 0;

  function handleSelectNotification(item) {
    if (!item.read && item._id) {
      dataCtx?.markRead(item._id);
    }
    setNotificationsOpen(false);
    if (item.kind === "table_booking") {
      navigate("/admin/bookings");
    } else if (item.kind === "takeaway_order") {
      navigate("/admin/takeaway");
    } else {
      navigate("/admin/orders");
    }
  }

  return (
    <div ref={notifRef} className="relative">
      <button
        type="button"
        onClick={() => setNotificationsOpen((prev) => !prev)}
        aria-label="View Activity Notifications"
        className={`relative flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-2xl border transition-all duration-200 ${
          isDark
            ? "border-white/10 bg-[#16100b]/80 hover:bg-white/10 text-ink"
            : "border-stone-300/80 bg-white/80 hover:bg-white text-ink shadow-sm"
        }`}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-linear-to-r from-red-600 to-amber-700 px-1 text-[11px] font-bold text-white shadow-lg">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {notificationsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.16 }}
className={`fixed left-4 right-4 top-20 sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-2xl z-50 ${              isDark
                ? "border-white/10 bg-[#17100b]/95 text-ink"
                : "border-stone-200 bg-white/95 text-ink shadow-xl"
            }`}
          >
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/5 dark:border-white/10">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm">Live Activity</span>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                  {unreadCount} unread
                </span>
                <span
                  title={sseConnected ? "Real-time stream connected" : "Polling fallback active"}
                  className={`h-2 w-2 rounded-full ${sseConnected ? "bg-emerald-500" : "bg-amber-500"}`}
                />
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => dataCtx?.markAllRead()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-brand hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs opacity-65">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500 mb-2 opacity-80" />
                No new orders or table bookings yet.
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-black/5 dark:divide-white/5">
                {notifications.map((item) => {
                  const isBooking = item.kind === "table_booking";
                  const isTakeaway = item.kind === "takeaway_order";
                  return (
                    <button
                      key={item._id || item.eventKey}
                      type="button"
                      onClick={() => handleSelectNotification(item)}
                      className={`w-full text-left flex items-start gap-3 px-4 py-3 transition hover:bg-amber-500/10 ${
                        !item.read
                          ? isDark
                            ? "bg-amber-500/[0.07]"
                            : "bg-amber-50/80"
                          : "opacity-75"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          isBooking
                            ? "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                            : isTakeaway
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        }`}
                      >
                        {isBooking ? (
                          <CalendarClock className="h-4 w-4" />
                        ) : isTakeaway ? (
                          <ShoppingBag className="h-4 w-4" />
                        ) : (
                          <Coffee className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{item.title}</span>
                          {!item.read && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-amber-600 dark:bg-brand" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-medium truncate">
                          {item.customerName}{" "}
                          <span className="font-mono text-[11px] opacity-75">({item.reference})</span>
                        </p>
                        {item.summary && (
                          <p className="mt-0.5 text-[11px] opacity-70 truncate">{item.summary}</p>
                        )}
                        <div className="mt-1 flex items-center justify-between text-[11px] opacity-55">
                          <span>{formatExactDateTime(item.createdAt)}</span>
                          <span className="font-semibold text-amber-700 dark:text-[#c4956a]">
                            {formatRelativeTime(item.createdAt, nowTick)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminShell() {
  const navigate = useNavigate();
  const token = getToken();
  const sessionMeta = getSessionMeta();
  const [authChecked, setAuthChecked] = useState(Boolean(token));

  // Requirement 5: Shared Theme Synchronization
  const [theme, setTheme] = useState(() => getInitialDashboardTheme());

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  // Owner profile & photo management
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [profile, setProfile] = useState({
    username: sessionMeta?.username || "",
    ownerName: sessionMeta?.ownerName || "Cafe Owner",
    designation: sessionMeta?.designation || "Owner & Master Roaster",
    avatarUrl: sessionMeta?.avatarUrl || "",
    email: sessionMeta?.email || "",
  });

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchContainerRef = useRef(null);

  // Notifications state
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [overviewData, setOverviewData] = useState(null);
  const [healthDbConnected, setHealthDbConnected] = useState(null);
  const [selectedNotificationOrder, setSelectedNotificationOrder] = useState(null);
  const notifRef = useRef(null);
  const [sessionWarningSeconds, setSessionWarningSeconds] = useState(null);
  const [renewingSession, setRenewingSession] = useState(false);

  // Sync theme
  useEffect(() => {
    setSessionTheme(theme);
  }, [theme]);

  // Prevent search indexing of admin dashboard routes
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    const created = !meta;
    const prevContent = meta?.getAttribute("content") || "";
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "robots");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", "noindex, nofollow");
    return () => {
      if (created) {
        meta.remove();
      } else {
        meta.setAttribute("content", prevContent);
      }
    };
  }, []);

  // Listen to cross-component theme changes
  useEffect(() => {
    function handleThemeChange(e) {
      if (e.detail?.theme && e.detail.theme !== theme) {
        setTheme(e.detail.theme);
      }
    }
    window.addEventListener("chaibean-theme-change", handleThemeChange);
    return () => window.removeEventListener("chaibean-theme-change", handleThemeChange);
  }, [theme]);

  // Auth guard & Requirement 4: 30-minute automatic session timeout
  useEffect(() => {
    let active = true;
    if (!getToken()) {
      verifyAdminSession().then((ok) => {
        if (!active) return;
        if (!ok) {
          navigate("/admin/login", { replace: true });
          return;
        }
        const meta = getSessionMeta();
        if (meta) {
          setProfile((prev) => ({
            ...prev,
            username: meta.username || prev.username,
            ownerName: meta.ownerName || prev.ownerName,
            designation: meta.designation || prev.designation,
            avatarUrl: meta.avatarUrl || "",
            email: meta.email || prev.email,
          }));
        }
        setAuthChecked(true);
      });
    }

    function checkSessionTimeout() {
      const meta = getSessionMeta();
      if (!meta?.expiresAt && !meta?.expiresTimestamp) return;

      const expTime = meta.expiresTimestamp || new Date(meta.expiresAt).getTime();
      const timeLeft = expTime - Date.now();

      if (timeLeft <= 0) {
        // Automatically log out expired session and redirect
        setSessionWarningSeconds(null);
        adminLogout();
        navigate("/admin/login?reason=timeout", { replace: true });
      } else if (timeLeft <= 2 * 60 * 1000) {
        setSessionWarningSeconds(Math.ceil(timeLeft / 1000));
      } else {
        setSessionWarningSeconds(null);
      }
    }

    // Check on mount and periodically every second
    checkSessionTimeout();
    const timer = setInterval(checkSessionTimeout, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [navigate]);

  // Fetch fresh owner profile from backend
  useEffect(() => {
    if (!token) return;
    getAdminProfile()
      .then((data) => {
        if (data) {
          setProfile({
            username: data.username || "",
            ownerName: data.ownerName || "Cafe Owner",
            designation: data.designation || "Owner & Master Roaster",
            avatarUrl: data.avatarUrl || "",
            email: data.email || "",
          });
        }
      })
      .catch(() => {});
  }, [token]);

  // Load overview & DB health (poll every 60s and pause when tab is hidden)
  useEffect(() => {
    if (!authChecked) return;
    const fetchOverview = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      getOverview()
        .then((data) => {
          setOverviewData(data);
          setHealthDbConnected(Boolean(data?.dbConnected ?? data?.database?.connected));
        })
        .catch(() => {
          checkBackendHealth()
            .then((h) => setHealthDbConnected(h?.database === "connected"))
            .catch(() => setHealthDbConnected(false));
        });
    };
    fetchOverview();
    const interval = setInterval(fetchOverview, 60000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchOverview();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authChecked]);

  // Global search debounce
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      const timer = setTimeout(() => {
        setSearchResults(null);
      }, 0);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchAll(trimmed);
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close search and notif on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  async function handleSignOut() {
    setLoggingOut(true);
    try {
      await adminLogout();
    } finally {
      setLoggingOut(false);
      setShowLogoutModal(false);
      navigate("/admin/login", { replace: true });
    }
  }

  const isDark = theme === "dark";
  const isDbOnline = Boolean(
    overviewData?.dbConnected ?? overviewData?.database?.connected ?? healthDbConnected
  );

  const renderNavGroup = (title, items) => (
    <div>
      <p
        className={`px-3 text-xs font-bold uppercase tracking-[0.22em] ${
          isDark ? "text-[#c4956a]" : "text-amber-800"
        }`}
      >
        {title}
      </p>
      <nav className="mt-1.5 space-y-0.5">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
                isActive
                  ? isDark
                    ? "bg-linear-to-r from-[#281b12] to-[#1d140d] text-ink border border-[#c4956a]/30 shadow-[0_4px_14px_rgba(0,0,0,0.35)] font-bold"
                    : "bg-linear-to-r from-amber-800 to-amber-950 text-white shadow-md font-bold"
                  : isDark
                  ? "text-ink/75 hover:bg-white/6 hover:text-ink border border-transparent"
                  : "text-ink-muted hover:bg-amber-900/5 hover:text-ink border border-transparent"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-3.5">
                  <item.icon
                    className={`h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive
                        ? isDark
                          ? "text-[#c4956a]"
                          : "text-white"
                        : isDark
                        ? "text-[#c4956a]/80"
                        : "text-amber-800"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      isActive
                        ? isDark
                          ? "bg-[#c4956a]/20 text-[#c4956a]"
                          : "bg-white/20 text-white"
                        : isDark
                        ? "bg-white/10 text-ink/70"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );

  return (
    <AdminDataProvider active={authChecked}>
      <div
        className={`relative min-h-screen lg:h-screen lg:overflow-hidden transition-colors duration-300 flex flex-col ${
        isDark ? "bg-[#120c08] text-ink" : "bg-canvas text-espresso"
      }`}
    >
      {/* 
        Clean Plain Background (No image blur, no photo overlay)
        Dark mode uses deep coffee #120c08; Light mode uses warm cream #faf6f0.
      */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 transition-colors duration-500 ${
          isDark ? "bg-[#120c08]" : "bg-canvas"
        }`}
      />

      {/* Naturally floating and moving coffee beans in background */}
      <CoffeeBeansCanvas mode={theme} count={18} className="z-0 opacity-80 md:opacity-100" />

      {/* TOP HEADER BAR */}
      <header
        className={`sticky top-0 z-40 flex h-20 shrink-0 items-center justify-between border-b px-4 sm:px-8 backdrop-blur-xl transition-colors duration-300 ${
          isDark
            ? "border-white/10 bg-[#120d09]/90 text-ink"
            : "border-amber-900/10 bg-white/90 text-espresso shadow-sm"
        }`}
      >
        {/* Left: Brand Identity with exact ChaiBean Logo */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-black/10 dark:border-white/10 lg:hidden"
            aria-label="Open sidebar"
          >
            <MenuIcon className="h-5 w-5" />
          </button>

          <Link to="/admin" className="flex items-center gap-3 group">
            <div className="relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-700/30 bg-linear-to-br from-[#edd9c0] to-[#f7eedf] shadow-md transition-transform duration-300 group-hover:scale-105 dark:border-white/15 dark:from-[#2a1a10] dark:to-[#1a0e08]">
              {logoFailed ? (
                <BeanEmblem />
              ) : (
                <img
                  src={LOGO_SRC}
                  alt="ChaiBean Logo"
                  onError={() => setLogoFailed(true)}
                  className="h-full w-full object-contain p-1"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 leading-tight">
                <span className="font-display text-lg sm:text-2xl font-bold tracking-tight text-ink dark:text-ink">
                  Chai<span className="text-amber-800 dark:text-brand">Bean</span>
                </span>
                <span
                  className={`hidden sm:inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    isDark
                      ? "bg-white/8 text-[#c4956a] border border-white/10"
                      : "bg-amber-100 text-amber-900 border border-amber-900/15"
                  }`}
                >
                  Admin Desk
                </span>
                {overviewData?.isDemo && (
                  <span
                    title="Simulated fallback records active"
                    className="hidden sm:inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-brand"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                    Demo Mode
                  </span>
                )}
                <span
                  title={isDbOnline ? "MongoDB Atlas Active" : "MongoDB Offline"}
                  className="hidden xl:inline-flex items-center gap-1 text-xs opacity-75 font-medium"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isDbOnline ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                  />
                  {isDbOnline ? "Atlas Live" : "DB Offline"}
                </span>
              </div>
              <p className="hidden sm:block text-xs opacity-75">Café Management Suite</p>
            </div>
          </Link>
        </div>

        {/* Center: Real Search Bar */}
        <div ref={searchContainerRef} className="relative hidden md:block max-w-md w-full mx-6">
          <div className="relative">
            <Search
              className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 ${
                isDark ? "text-ink/40" : "text-stone-400"
              }`}
            />
            <input
              type="text"
              placeholder="Search products, orders, patrons, telemetry…"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              className={`w-full rounded-full py-2 pl-10 pr-4 text-xs font-medium outline-none transition-all duration-200 ${
                isDark
                  ? "border border-white/10 bg-[#18110b]/85 text-ink placeholder-[#ede8df]/35 focus:border-[#c4956a] focus:bg-[#20160f]"
                  : "border border-amber-900/15 bg-white/90 text-ink placeholder-stone-400 focus:border-amber-700 focus:bg-white shadow-sm"
              }`}
            />
            {searching && (
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" />
              </div>
            )}
          </div>

          {/* Search Results Dropdown */}
          <AnimatePresence>
            {searchOpen && searchResults && searchQuery.trim() && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className={`absolute left-0 right-0 top-full mt-2 max-h-96 overflow-y-auto rounded-3xl p-4 shadow-2xl border backdrop-blur-2xl z-50 ${
                  isDark
                    ? "border-white/10 bg-[#16100b]/95 text-ink"
                    : "border-stone-200 bg-white/95 text-ink shadow-xl"
                }`}
              >
                <div className="space-y-4 text-xs">
                  {/* Products */}
                  {searchResults.products?.length > 0 && (
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-xs text-amber-500">
                        Products ({searchResults.products.length})
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {searchResults.products.map((p) => (
                          <Link
                            key={p._id}
                            to="/admin/products"
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-xl p-2 hover:bg-black/10 dark:hover:bg-white/5 transition"
                          >
                            <span className="font-medium">{p.name}</span>
                            <span className="opacity-60">Rs {p.price}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Orders */}
                  {searchResults.orders?.length > 0 && (
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-xs text-sky-400">
                        Orders ({searchResults.orders.length})
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {searchResults.orders.map((o) => (
                          <Link
                            key={o._id}
                            to="/admin/orders"
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-xl p-2 hover:bg-black/10 dark:hover:bg-white/5 transition"
                          >
                            <div>
                              <span className="font-semibold">{o.orderNumber}</span>
                              <span className="ml-2 opacity-65">{o.customerName}</span>
                            </div>
                            <span className="font-medium text-emerald-400">Rs {o.totalAmount}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Customers */}
                  {searchResults.customers?.length > 0 && (
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-xs text-emerald-400">
                        Customers ({searchResults.customers.length})
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {searchResults.customers.map((c) => (
                          <Link
                            key={c.id}
                            to="/admin/customers"
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-xl p-2 hover:bg-black/10 dark:hover:bg-white/5 transition"
                          >
                            <span className="font-medium">{c.name}</span>
                            <span className="opacity-60">{c.phone}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.products?.length === 0 &&
                    searchResults.orders?.length === 0 &&
                    searchResults.customers?.length === 0 && (
                      <div className="py-4 text-center opacity-60">
                        No matches found for "{searchQuery}".
                      </div>
                    )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notifications Bell */}
          <NotificationBellPanel
            isDark={isDark}
            notifRef={notifRef}
            notificationsOpen={notificationsOpen}
            setNotificationsOpen={setNotificationsOpen}
          />

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className={`flex h-11 w-11 md:h-10 md:w-10 items-center justify-center rounded-2xl border transition-all duration-200 ${
              isDark
                ? "border-white/10 bg-[#16100b]/80 hover:bg-white/10 text-[#c4956a]"
                : "border-stone-300/80 bg-white/80 hover:bg-white text-amber-900 shadow-sm"
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Quick link to public cafe website */}
          <Link
            to="/"
            target="_blank"
            className={`hidden sm:flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold border transition-all duration-200 ${
              isDark
                ? "border-white/10 bg-[#16100b]/80 text-ink/80 hover:text-[#c4956a] hover:border-[#c4956a]/40"
                : "border-stone-300/80 bg-white/80 text-ink-muted hover:text-amber-900 shadow-sm"
            }`}
          >
            <span>Public Café</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-50" />
          </Link>

          {/* Header Owner Avatar (36px fixed square) */}
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            aria-label="Open owner profile"
            title={`${profile.ownerName} — Edit Profile`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-brand transition hover:scale-105"
          >
            <OwnerAvatar name={profile.ownerName} avatarUrl={profile.avatarUrl} size="sm" />
          </button>
        </div>
      </header>

      {/* MAIN LAYOUT: SIDEBAR + CONTENT AREA (Independent scrolling containers on desktop) */}
      <div className="relative z-10 flex flex-1 min-h-0 overflow-hidden">
        {/* DESKTOP SIDEBAR - Constant height, independent scroll (no visible scrollbar), full nav + bottom profile */}
        <aside
          className={`hidden lg:flex h-full w-72 shrink-0 flex-col border-r px-4 py-4 backdrop-blur-xl transition-colors duration-300 ${
            isDark
              ? "border-white/10 bg-linear-to-b from-[#130d09]/95 to-[#0e0906]/95 text-ink"
              : "border-amber-900/10 bg-linear-to-b from-white/95 to-[#fbf7f1]/95 text-espresso shadow-sm"
          }`}
        >
          <div className="admin-scroll flex-1 min-h-0 overflow-y-auto space-y-4 pb-2">
            {/* Navigation Items */}
            {renderNavGroup("Operations", OPERATIONS_NAV)}
            {renderNavGroup("Catalogue", CATALOGUE_NAV)}
            {renderNavGroup("Patrons & Service", PATRON_NAV)}
            {renderNavGroup("Security & System", SECURITY_NAV)}

            {/* Refined Owner Profile Area below navigation with clean spacing */}
            <div className="mt-6 pt-4 border-t border-amber-900/10 dark:border-white/10 space-y-2">
            <div
              className={`group relative flex items-center justify-between rounded-2xl p-2.5 border transition-all ${
                isDark
                  ? "border-white/10 bg-[#16100b]/85 hover:border-[#c4956a]/40"
                  : "border-stone-200 bg-white/90 shadow-sm hover:border-amber-700/30"
              }`}
            >
              <div
                onClick={() => setProfileModalOpen(true)}
                className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 pr-1"
                title="Click to change profile picture or details"
              >
                {/* Circular Profile Picture Container (40px fixed square) */}
                <OwnerAvatar
                  name={profile.ownerName}
                  avatarUrl={profile.avatarUrl}
                  size="md"
                  showPresence
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-bold leading-tight truncate">{profile.ownerName}</p>
                    <Camera className="h-3.5 w-3.5 opacity-0 group-hover:opacity-60 transition shrink-0" />
                  </div>
                  <p
                    className={`text-xs font-medium leading-tight truncate mt-0.5 ${
                      isDark ? "text-[#c4956a]" : "text-amber-800"
                    }`}
                  >
                    {profile.designation}
                  </p>
                </div>
              </div>

              {/* Quick Profile Edit trigger */}
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isDark
                    ? "border-white/10 bg-white/5 text-ink/70 hover:border-amber-500/30 hover:bg-white/10"
                    : "border-stone-200 bg-stone-50 text-ink-muted hover:bg-stone-100"
                }`}
                title="Edit Profile"
                aria-label="Edit Profile"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            {/* Change Password entry with key icon */}
            <button
              type="button"
              onClick={() => setChangePasswordModalOpen(true)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                isDark
                  ? "border-white/10 bg-white/5 hover:bg-white/10 text-ink"
                  : "border-stone-200 bg-stone-50 hover:bg-stone-100 text-ink"
              }`}
              title="Change Admin Password"
            >
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4 text-amber-600 dark:text-brand" />
                <span>Change Password</span>
              </div>
              <span className="text-xs opacity-60">Security &rarr;</span>
            </button>

            {/* Sign out button with text-sm and h-5 w-5 icon */}
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
                isDark
                  ? "border-red-500/20 bg-red-950/20 text-red-400 hover:bg-red-950/30 hover:border-red-500/40"
                  : "border-stone-200 bg-stone-50 text-ink-muted hover:bg-red-50 hover:text-red-700 hover:border-red-200"
              }`}
            >
              <LogOut className="h-5 w-5" />
              <span>Sign Out</span>
            </button>
            </div>
          </div>
        </aside>

        {/* MOBILE NAVIGATION DRAWER */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                aria-hidden="true"
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
              />
              <motion.div
                initial={{ opacity: 0, x: -300 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -300 }}
                transition={{ duration: 0.25 }}
                className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] p-5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-hidden backdrop-blur-2xl lg:hidden ${
                  isDark ? "bg-[#140e09] text-ink" : "bg-white text-ink"
                }`}
              >
                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex shrink-0 items-center justify-between pb-5 border-b border-black/10 dark:border-white/10">
                    <div className="flex items-center gap-3">
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-700/30 bg-linear-to-br from-[#edd9c0] to-[#f7eedf] shadow-sm dark:border-white/15 dark:from-[#2a1a10] dark:to-[#1a0e08]">
                        {logoFailed ? (
                          <BeanEmblem />
                        ) : (
                          <img
                            src={LOGO_SRC}
                            alt="ChaiBean Logo"
                            onError={() => setLogoFailed(true)}
                            className="h-full w-full object-contain p-1"
                          />
                        )}
                      </div>
                      <div>
                        <h2 className="font-display text-lg font-bold">
                          Chai<span className="text-amber-800 dark:text-brand">Bean</span>
                        </h2>
                        <p className="text-xs uppercase tracking-wider text-amber-600 dark:text-brand">
                          Admin Desk
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-1 opacity-70 hover:opacity-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="admin-scroll mt-5 flex-1 min-h-0 space-y-6 overflow-y-auto pr-1">
                    {renderNavGroup("Operations", OPERATIONS_NAV)}
                    {renderNavGroup("Catalogue", CATALOGUE_NAV)}
                    {renderNavGroup("Patrons & Service", PATRON_NAV)}
                    {renderNavGroup("Security & System", SECURITY_NAV)}
                  </div>
                </div>

              {/* Mobile Profile & Logout */}
              <div className="pt-6 border-t border-black/10 dark:border-white/10 space-y-2.5">
                <div
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileModalOpen(true);
                  }}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-black/5 dark:bg-white/5 cursor-pointer"
                >
                  <OwnerAvatar name={profile.ownerName} avatarUrl={profile.avatarUrl} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{profile.ownerName}</p>
                    <p className="text-xs text-amber-600 dark:text-brand truncate">{profile.designation}</p>
                  </div>
                </div>

                {/* Mobile Change Password entry */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setChangePasswordModalOpen(true);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5"
                >
                  <div className="flex items-center gap-2">
                    <Key className="h-4 w-4 text-amber-600 dark:text-brand" />
                    <span>Change Password</span>
                  </div>
                  <span className="text-xs opacity-60">Security &rarr;</span>
                </button>

                {/* Mobile Sign out button */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowLogoutModal(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/20 bg-red-950/20 py-3 text-sm font-semibold text-red-400 hover:bg-red-950/30"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* MAIN OUTLET CONTAINER (scrolls independently from sidebar) */}
        <main className="admin-scroll h-full min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
          {authChecked ? (
            <Outlet />
          ) : (
            <div className="space-y-6 animate-pulse">
              <div className="h-9 w-56 rounded-2xl bg-amber-900/10 dark:bg-white/10" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 rounded-3xl bg-amber-900/10 dark:bg-white/5" />
                ))}
              </div>
              <div className="h-64 rounded-3xl bg-amber-900/10 dark:bg-white/5" />
            </div>
          )}
        </main>
      </div>

      {/* OWNER PROFILE EDIT MODAL */}
      <OwnerProfileModal
        key={profileModalOpen ? "profile-open" : "profile-closed"}
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        currentProfile={profile}
        onProfileUpdated={(updated) => setProfile(updated)}
        onOpenChangePassword={() => setChangePasswordModalOpen(true)}
        isDark={isDark}
      />

      {/* CHANGE PASSWORD MODAL */}
      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
        isDark={isDark}
      />

      {/* NOTIFICATION ORDER MODAL */}
      <AnimatePresence>
        {selectedNotificationOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedNotificationOrder(null)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative w-full max-w-md rounded-[2.5rem] p-6 shadow-2xl border backdrop-blur-2xl ${
                isDark
                  ? "border-white/10 bg-[#16100b] text-ink"
                  : "border-stone-200 bg-white text-ink"
              }`}
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-brand">
                    Order Details
                  </span>
                  <h3 className="font-display text-xl font-bold">
                    {selectedNotificationOrder.orderNumber}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotificationOrder(null)}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-black/5 dark:border-white/5">
                  <span className="opacity-60">Customer Name:</span>
                  <span className="font-bold">{selectedNotificationOrder.customerName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-black/5 dark:border-white/5">
                  <span className="opacity-60">Contact Phone:</span>
                  <span className="font-bold">{selectedNotificationOrder.customerPhone}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-black/5 dark:border-white/5">
                  <span className="opacity-60">Table / Seating:</span>
                  <span className="font-bold">{selectedNotificationOrder.tableNumber}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-black/5 dark:border-white/5">
                  <span className="opacity-60">Total Amount:</span>
                  <span className="font-bold text-emerald-400 text-sm">
                    Rs {selectedNotificationOrder.totalAmount}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedNotificationOrder(null)}
                  className="flex-1 rounded-full border border-black/10 dark:border-white/10 py-2.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Close
                </button>
                <Link
                  to="/admin/orders"
                  onClick={() => setSelectedNotificationOrder(null)}
                  className="flex-1 rounded-full bg-linear-to-r from-amber-800 to-amber-950 text-white py-2.5 text-xs font-bold text-center shadow-lg hover:brightness-110"
                >
                  Manage in Orders
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SIGN OUT CONFIRMATION MODAL */}
      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !loggingOut && setShowLogoutModal(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`relative w-full max-w-sm rounded-4xl p-6 shadow-2xl border backdrop-blur-2xl ${
                isDark
                  ? "border-white/10 bg-[#16100b] text-ink"
                  : "border-stone-200 bg-white text-ink"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-brand">
                <LogOut className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold">Sign Out of Console?</h3>
              <p className="mt-2 text-xs leading-relaxed opacity-75">
                This will immediately invalidate your active session token on the server and require
                the owner master key to sign in again.
              </p>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 rounded-full border border-black/10 dark:border-white/10 py-2.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleSignOut}
                  className="flex-1 rounded-full bg-linear-to-r from-red-600 to-amber-700 py-2.5 text-xs font-bold text-white shadow-lg hover:brightness-110 disabled:opacity-50"
                >
                  {loggingOut ? "Signing out…" : "Confirm Sign Out"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Session Expiry Warning Banner (H10) */}
      {sessionWarningSeconds !== null && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex sm:max-w-sm items-center gap-3 rounded-2xl border border-amber-500/40 bg-[#1f130c]/95 px-4 py-3 text-xs text-amber-50 shadow-2xl backdrop-blur-xl">
          <div className="flex-1">
            <p className="font-bold text-amber-300">
              Your session ends in {Math.floor(sessionWarningSeconds / 60)}:
              {String(sessionWarningSeconds % 60).padStart(2, "0")}
            </p>
            <p className="text-xs text-amber-100/80">
              Stay signed in to continue your work without losing unsaved changes.
            </p>
          </div>
          <button
            type="button"
            disabled={renewingSession}
            onClick={async () => {
              setRenewingSession(true);
              try {
                await renewAdminSession();
                setSessionWarningSeconds(null);
              } catch {
                // Handled by api.js 401 redirect if expired
              } finally {
                setRenewingSession(false);
              }
            }}
            className="shrink-0 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-espresso-deep transition hover:bg-amber-400 disabled:opacity-50"
          >
            {renewingSession ? "Extending..." : "Stay signed in"}
          </button>
        </div>
      )}

      {/* Global Admin Toast Notification System */}
      <ToastContainer />
    </div>
    </AdminDataProvider>
  );
}
