import { useState, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  ShieldAlert,
  Sun,
  Moon,
  ShieldCheck,
  Coffee,
  HelpCircle,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { getToken, adminLogin, verifyAdminSession } from "./api";
import CoffeeBeansCanvas from "./CoffeeBeansCanvas";
import SmokeSteamCanvas from "./SmokeSteamCanvas";
import { getInitialLoginTheme, setSessionTheme } from "./theme";
import { CAFE_CONFIG } from "../lib/cafeConfig";

const LOGO_SRC = `${import.meta.env.BASE_URL}chaibean-logo.svg`;

function BeanEmblem() {
  return (
    <svg viewBox="0 0 48 48" fill="none" className="h-full w-full p-1.5" role="img" aria-label="ChaiBean Emblem">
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

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [theme, setTheme] = useState(() => getInitialLoginTheme());

  const [username, setUsername] = useState(() => {
    try {
      return localStorage.getItem("admin_remembered_username") || "";
    } catch {
      return "";
    }
  });
  const [rememberUsername, setRememberUsername] = useState(() => {
    try {
      return Boolean(localStorage.getItem("admin_remembered_username"));
    } catch {
      return false;
    }
  });

  const [password, setPassword] = useState("");
  const [showUsername, setShowUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [error, setError] = useState("");
  const [lockoutTimer, setLockoutTimer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // Check for session timeout notice in query params
  const [sessionTimeoutNotice, setSessionTimeoutNotice] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("reason") === "timeout" || params.get("timeout") === "true";
  });

  // Check for status/success notice passed via navigation state or query params
  const [statusNotice] = useState(() => {
    const params = new URLSearchParams(location.search);
    return location.state?.message || params.get("message") || "";
  });

  // Sync theme changes to session storage and DOM
  useEffect(() => {
    setSessionTheme(theme);
  }, [theme]);

  // Prevent search indexing of admin login route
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

  // If already authenticated and token valid, redirect straight to dashboard
  useEffect(() => {
    let active = true;
    if (getToken()) {
      navigate("/admin", { replace: true });
      return () => {
        active = false;
      };
    }
    verifyAdminSession().then((ok) => {
      if (active && ok) {
        navigate("/admin", { replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  // Lockout countdown timer
  useEffect(() => {
    if (!lockoutTimer || lockoutTimer <= 0) return;
    const interval = setInterval(() => {
      setLockoutTimer((prev) => {
        if (prev <= 1) {
          setError("");
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function handleKeyEvent(e) {
    if (typeof e.getModifierState === "function") {
      setCapsLockActive(e.getModifierState("CapsLock"));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (lockoutTimer && lockoutTimer > 0) return;

    setError("");
    setSessionTimeoutNotice(false);

    if (!username.trim()) {
      setError("Please enter the administrator username.");
      return;
    }

    if (!password) {
      setError("Please enter the administrator password.");
      return;
    }

    if (rememberUsername) {
      try {
        localStorage.setItem("admin_remembered_username", username.trim());
      } catch {
        // ignore storage blocked
      }
    } else {
      try {
        localStorage.removeItem("admin_remembered_username");
      } catch {
        // ignore
      }
    }

    setBusy(true);
    try {
      await adminLogin({
        username: username.trim(),
        password,
      });

      setSessionTheme(theme);
      navigate("/admin", { replace: true });
    } catch (err) {
      if (err.status === 429 || err.locked) {
        const secs = err.retryAfterSeconds || 900;
        setLockoutTimer(secs);
        setError(
          `Security lockout active: maximum failed attempts recorded. Access locked for ${Math.ceil(
            secs / 60
          )} minutes.`
        );
      } else {
        if (typeof err.attemptsRemaining === "number") {
          setError(
            `${err.message} (${err.attemptsRemaining} ${
              err.attemptsRemaining === 1 ? "attempt" : "attempts"
            } left before temporary lockout)`
          );
        } else {
          setError(err.message || "Authentication rejected by server.");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  function formatLockoutTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  const isDark = theme === "dark";

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 flex items-center justify-center px-4 pt-20 pb-8 sm:p-6 lg:p-8 ${
        isDark ? "bg-[#0d0906] text-[#ede8df]" : "bg-[#f5ede2] text-[#24140e]"
      }`}
    >
      {/* Subtle Ambient Radial Glow (replaces distracting background photo) */}
      <div
        className={`pointer-events-none absolute inset-0 transition-colors duration-500 ${
          isDark
            ? "bg-[radial-gradient(circle_at_25%_20%,rgba(196,149,106,0.14),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(120,53,15,0.18),transparent_60%)]"
            : "bg-[radial-gradient(circle_at_25%_20%,rgba(180,83,9,0.10),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(196,149,106,0.16),transparent_60%)]"
        }`}
      />

      {/* Coffee & tea steam particle canvas */}
      <SmokeSteamCanvas mode={theme} className="z-[1]" />

      {/* Medium-sized floating coffee beans */}
      <CoffeeBeansCanvas mode={theme} count={18} className="z-[2]" />

      {/* Top Floating Header Bar */}
      <header className="absolute top-5 left-5 right-5 sm:top-8 sm:left-8 sm:right-8 z-20 flex items-center justify-between pointer-events-auto">
        <Link
          to="/"
          className={`group flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold backdrop-blur-md border transition-all duration-300 shadow-sm ${
            isDark
              ? "border-white/10 bg-[#16100b]/85 text-[#ede8df]/90 hover:border-[#c4956a]/60 hover:bg-[#20160f] hover:text-[#c4956a]"
              : "border-amber-900/15 bg-white/90 text-stone-700 hover:border-amber-800 hover:bg-white hover:text-amber-950"
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
          <span>Return to Café</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setHelpOpen((prev) => !prev)}
            aria-label="Admin Help"
            className={`flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 shadow-sm ${
              isDark
                ? "border-white/10 bg-[#16100b]/85 text-[#c4956a] hover:bg-white/10"
                : "border-amber-900/15 bg-white/90 text-amber-900 hover:bg-white"
            }`}
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className={`flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 shadow-sm ${
              isDark
                ? "border-white/10 bg-[#16100b]/85 text-[#c4956a] hover:bg-white/10"
                : "border-amber-900/15 bg-white/90 text-amber-900 hover:bg-white"
            }`}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Split Layout Container */}
      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Story Column (Desktop Only) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-center pr-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-800/30 bg-amber-950/20 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-800 dark:border-[#C4956A]/30 dark:bg-[#C4956A]/10 dark:text-[#C4956A] w-fit backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Operations Desk</span>
            </div>

            <h1 className="mt-4 font-display text-4xl xl:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-[#F5F0E8] leading-tight">
              Master Roastery &amp; Concierge Console
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-stone-600 dark:text-[#A69587]">
              Welcome to the central pulse of ChaiBean. Monitor artisan table bookings, oversee live counter orders, manage seasonal single-origin harvests, and review patron feedback in real time.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-amber-900/10 bg-white/60 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#1A130E]/60">
                <span className="text-xs font-bold text-amber-800 dark:text-[#C4956A] uppercase tracking-wider">Session Security</span>
                <p className="mt-1 font-display text-xl font-bold text-stone-900 dark:text-[#F5F0E8]">30-Min Auto-Lock</p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-[#6E5E54]">Cryptographic cookie protection</p>
              </div>
              <div className="rounded-2xl border border-amber-900/10 bg-white/60 p-4 backdrop-blur-md dark:border-white/10 dark:bg-[#1A130E]/60">
                <span className="text-xs font-bold text-amber-800 dark:text-[#C4956A] uppercase tracking-wider">Live Telemetry</span>
                <p className="mt-1 font-display text-xl font-bold text-stone-900 dark:text-[#F5F0E8]">100% Genuine</p>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-[#6E5E54]">Zero synthetic mock data</p>
              </div>
            </div>
          </div>

          {/* Right Login Card Column */}
          <div className="lg:col-span-6 flex justify-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className={`w-full max-w-[430px] rounded-3xl p-5 sm:p-9 shadow-2xl backdrop-blur-xl border transition-all duration-300 ${
                isDark
                  ? "border-white/10 bg-[#16100b]/92 text-[#ede8df] shadow-[0_25px_65px_rgba(0,0,0,0.65)]"
                  : "border-amber-900/15 bg-white/94 text-stone-900 shadow-[0_20px_50px_rgba(70,40,20,0.14)]"
              }`}
            >
              <div className="flex flex-col items-center justify-center text-center">
                <Link
                  to="/"
                  title="Visit ChaiBean Public Website"
                  aria-label="Visit ChaiBean Public Website"
                  className="group/logo relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-700/30 bg-linear-to-br from-[#edd9c0] to-[#f7eedf] shadow-md transition-all duration-300 hover:scale-105 active:scale-95 hover:shadow-lg sm:h-16 sm:w-16 dark:border-white/15 dark:from-[#2a1a10] dark:to-[#1a0e08]"
                >
                  {logoFailed ? (
                    <BeanEmblem />
                  ) : (
                    <img
                      src={LOGO_SRC}
                      alt="ChaiBean Logo"
                      onError={() => setLogoFailed(true)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover/logo:scale-105"
                    />
                  )}
                </Link>

                <div className="mt-3.5 flex items-center gap-1.5">
                  <span className="font-display text-2xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
                    Chai<span className="text-amber-800 dark:text-[#c4956a]">Bean</span>
                  </span>
                  <span className="rounded-full bg-amber-100 dark:bg-white/[0.08] border border-amber-300/80 dark:border-white/10 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-[#c4956a]">
                    Admin Desk
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-stone-600 dark:text-[#A69587]">
                  Sign in with verified administrator credentials
                </p>
              </div>

              {/* Session Timeout Clean Notification Banner */}
              <AnimatePresence>
                {sessionTimeoutNotice && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 backdrop-blur-md"
                  >
                    <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>Session Expired</span>
                    </div>
                    <p className="mt-1 leading-relaxed opacity-90 text-xs">
                      Your authenticated session has ended after 30 minutes of inactivity. Please sign in again.
                    </p>
                  </motion.div>
                )}

                {statusNotice && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: -6 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-900 dark:text-emerald-200 backdrop-blur-md"
                  >
                    <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Security Update</span>
                    </div>
                    <p className="mt-1 leading-relaxed opacity-90 text-xs">
                      {statusNotice}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Authentication Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {/* Username Input */}
                <div>
                  <label
                    htmlFor="admin-username"
                    className="block text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <div
                      className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 ${
                        isDark ? "text-[#c4956a]" : "text-amber-800"
                      }`}
                    >
                      <User className="h-4 w-4" />
                    </div>
                    <input
                      id="admin-username"
                      type={showUsername ? "text" : "password"}
                      autoComplete="username"
                      value={username}
                      disabled={busy || (lockoutTimer !== null && lockoutTimer > 0)}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter administrator username"
                      className={`w-full min-h-[48px] rounded-2xl py-2.5 pl-10 pr-11 text-base sm:text-sm font-medium outline-none transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isDark
                          ? "border border-white/15 bg-[#0f0b08]/85 text-[#f5f0e8] placeholder-[#ede8df]/50 focus:border-[#c4956a] focus:bg-[#18110b] focus:ring-3 focus:ring-[#c4956a]/15"
                          : "border border-amber-900/25 bg-white/95 text-stone-900 placeholder-stone-500 focus:border-amber-700 focus:bg-white focus:ring-3 focus:ring-amber-700/15 shadow-sm"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowUsername((prev) => !prev)}
                      aria-label={showUsername ? "Hide username" : "Show username"}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-stone-400 hover:text-amber-700 dark:hover:text-[#c4956a] transition"
                    >
                      {showUsername ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300"
                    >
                      Password
                    </label>
                    {capsLockActive && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                        <AlertCircle className="h-3 w-3" />
                        Caps Lock ON
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <div
                      className={`pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 ${
                        isDark ? "text-[#c4956a]" : "text-amber-800"
                      }`}
                    >
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      disabled={busy || (lockoutTimer !== null && lockoutTimer > 0)}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKeyEvent}
                      onKeyUp={handleKeyEvent}
                      placeholder="Enter administrator password"
                      className={`w-full min-h-[48px] rounded-2xl py-2.5 pl-10 pr-11 text-base sm:text-sm font-medium outline-none transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isDark
                          ? "border border-white/15 bg-[#0f0b08]/85 text-[#f5f0e8] placeholder-[#ede8df]/50 focus:border-[#c4956a] focus:bg-[#18110b] focus:ring-3 focus:ring-[#c4956a]/15"
                          : "border border-amber-900/25 bg-white/95 text-stone-900 placeholder-stone-500 focus:border-amber-700 focus:bg-white focus:ring-3 focus:ring-amber-700/15 shadow-sm"
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`absolute inset-y-0 right-0 flex items-center pr-3.5 transition-colors ${
                        isDark ? "text-[#ede8df]/40 hover:text-[#c4956a]" : "text-stone-400 hover:text-amber-900"
                      }`}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Username Checkbox */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-stone-600 dark:text-[#A69587]">
                    <input
                      type="checkbox"
                      checked={rememberUsername}
                      onChange={(e) => setRememberUsername(e.target.checked)}
                      className="h-4 w-4 rounded-md border-amber-900/20 text-amber-800 focus:ring-amber-700 dark:border-white/10 dark:bg-[#1A130E] dark:text-[#C4956A]"
                    />
                    <span>Remember username</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="min-h-[44px] sm:min-h-0 px-1 font-semibold text-amber-900 dark:text-[#d8ab7e] hover:underline"
                  >
                    Need Help?
                  </button>
                </div>

                {/* Lockout Notice Banner */}
                <AnimatePresence>
                  {lockoutTimer && lockoutTimer > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      role="alert"
                      aria-live="assertive"
                      className="rounded-2xl border border-red-500/30 bg-red-950/40 p-3.5 text-xs text-red-200 backdrop-blur-md"
                    >
                      <div className="flex items-center gap-2 font-semibold text-red-300">
                        <ShieldAlert className="h-4 w-4 text-red-400" />
                        <span>Security Cooldown Active</span>
                      </div>
                      <p className="mt-1 leading-relaxed text-red-200/90 text-xs">
                        Too many failed attempts. Login temporarily paused for protection.
                      </p>
                      <div className="mt-2 flex items-center gap-2 font-mono text-xs font-bold text-red-300">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Unlock in: {formatLockoutTime(lockoutTimer)}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Inline Error Banner */}
                <AnimatePresence>
                  {error && (!lockoutTimer || lockoutTimer <= 0) && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      role="alert"
                      aria-live="polite"
                      className="flex items-start gap-2.5 rounded-2xl border border-amber-600/30 bg-amber-950/30 p-3 text-xs text-amber-200 backdrop-blur-md"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <p className="font-medium text-amber-200/95 leading-relaxed">{error}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={busy || (lockoutTimer !== null && lockoutTimer > 0)}
                  className="group relative flex w-full min-h-[46px] items-center justify-center gap-2 overflow-hidden rounded-2xl bg-linear-to-r from-amber-800 via-amber-900 to-[#422013] py-3 text-sm font-bold tracking-wide uppercase text-white shadow-[0_6px_20px_rgba(66,32,19,0.35)] transition-all duration-300 hover:shadow-[0_8px_25px_rgba(66,32,19,0.5)] hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 dark:from-[#C4956A] dark:via-[#B88655] dark:to-[#A77545] dark:text-[#0D0906]"
                >
                  {busy ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white dark:border-[#0D0906] border-t-transparent" />
                      <span>Authenticating…</span>
                    </div>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>

              {/* Security Footnote */}
              <div className="mt-6 border-t border-black/5 dark:border-white/10 pt-4 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-stone-700 dark:text-[#c4b5a6]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>ChaiBean Protection · 30-min auto-timeout &amp; rate limit active</span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-amber-900/15 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#1A130E]">
            <div className="flex items-center gap-3 text-amber-800 dark:text-[#C4956A]">
              <Coffee className="h-6 w-6" />
              <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#F5F0E8]">Admin Support</h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone-600 dark:text-[#A69587]">
              For forgotten credentials or account unlocks, contact the system administrator or café owner directly at:
            </p>
            <div className="mt-3 rounded-2xl bg-amber-500/10 p-3 text-center font-mono text-xs font-semibold text-amber-900 dark:text-[#C4956A]">
              {CAFE_CONFIG.email}
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-xl bg-amber-800 px-4 py-2 text-xs font-bold uppercase text-white hover:bg-amber-900 dark:bg-[#C4956A] dark:text-[#0D0906]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
