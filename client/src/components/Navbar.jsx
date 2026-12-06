// =================================================================================================
// [COMMIT] fix(navbar): Reload always returns to the homepage hero; logo click returns to the top
// RATIONALE: 1. The browser restored the previous URL and scroll position on refresh. Scroll
//               restoration is now manual, and a page reload (button, Ctrl+R, F5) resets the URL
//               to the homepage root before the router mounts, so the app opens on the Hero Section.
//            2. Clicking the ChaiBean logo scrolls to the top (smoothly when already on the
//               homepage) and closes the mobile menu. Routing is unchanged; the site stays an SPA.
//            Brand emblem fallback and the dark-theme palette are unchanged.
// =================================================================================================

import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { CAFE_CONFIG } from "../lib/cafeConfig";
import { motion, AnimatePresence } from "motion/react";
import { Menu as MenuIcon, X, Sun, Moon, Calendar, Phone, ShoppingBag } from "lucide-react";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/booking?tab=takeaway", label: "Order" },
  { to: "/booking", label: "Booking" },
  { to: "/about", label: "Our Story" },
];

const CART_STORAGE_KEY = "chaibean-takeaway-cart";

function readCartCount() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "{}");
    if (!raw || typeof raw !== "object") return 0;
    return Object.values(raw).reduce((sum, qty) => sum + (Number(qty) > 0 ? Number(qty) : 0), 0);
  } catch {
    return 0;
  }
}

const LOGO_SRC = `${import.meta.env.BASE_URL}chaibean-logo.svg`;

const scrollToTop = (behavior = "auto") => {
  window.scrollTo({ top: 0, left: 0, behavior });
};

// Built-in emblem (coffee bean with a tea leaf). Used only when the logo image cannot be loaded.
function BeanEmblem() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="h-full w-full p-1.5"
      role="img"
      aria-label="ChaiBean Emblem"
    >
      {/* Coffee bean */}
      <g transform="rotate(-30 22 27)">
        <ellipse cx="22" cy="27" rx="13" ry="9.5" fill="#4a2616" stroke="#2a130a" strokeWidth="1.2" />
        <path
          d="M10.5 27 C16 23.5 19 30.5 22 27 C25 23.5 28 30.5 33.5 27"
          stroke="#e9c9a3"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      {/* Tea leaf */}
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

export default function Navbar({ dark, toggleDark }) {
  const [openRoute, setOpenRoute] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [cartCount, setCartCount] = useState(readCartCount);
  const location = useLocation();
  const currentRoute = `${location.pathname}${location.search}`;
  const open = openRoute === currentRoute;
  const setOpen = (next) => {
    setOpenRoute((prev) => {
      const resolved = typeof next === "function" ? next(prev === currentRoute) : next;
      return resolved ? currentRoute : null;
    });
  };
  const drawerRef = useRef(null);
  const toggleBtnRef = useRef(null);

  // Trap focus inside mobile drawer and close on Escape
  useEffect(() => {
    if (!open) return undefined;
    const drawer = drawerRef.current;
    const focusables = drawer
      ? Array.from(drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      : [];
    if (focusables.length > 0) {
      focusables[0].focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenRoute(null);
        toggleBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    const syncCart = () => setCartCount(readCartCount());
    window.addEventListener("storage", syncCart);
    window.addEventListener("chaibean-cart-updated", syncCart);
    return () => {
      window.removeEventListener("storage", syncCart);
      window.removeEventListener("chaibean-cart-updated", syncCart);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleKey = (e) => e.key === "Escape" && setOpenRoute(null);
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Logo click: close the mobile menu and go to the top. The Link still handles navigation to "/".
  const handleLogoClick = () => {
    setOpen(false);
    scrollToTop(location.pathname === "/" ? "smooth" : "auto");
  };

  return (
    <motion.header
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="fixed top-3 left-1/2 z-50 w-[94%] max-w-6xl -translate-x-1/2 sm:top-4"
    >
      {/* ── Main Navigation Ribbon ── */}
      <nav
        className={`flex items-center justify-between rounded-full border px-4 py-2 sm:px-6 sm:py-2.5 transition-all duration-300 ${
          scrolled
            ? "border-border-soft bg-white/95 shadow-[0_12px_36px_rgba(139,90,43,0.14)] backdrop-blur-xl dark:bg-card/95 dark:shadow-[0_14px_38px_rgba(0,0,0,0.75)]"
            : "border-border-soft bg-white/85 shadow-[0_8px_25px_rgba(139,90,43,0.08)] backdrop-blur-md dark:bg-card/88 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]"
        }`}
      >
        {/* Brand Emblem */}
        <Link
          to="/"
          onClick={handleLogoClick}
          className="group flex items-center gap-3 transition-transform hover:scale-[1.02]"
          aria-label="ChaiBean Home"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-brand/30 bg-card-elevated shadow-sm transition-transform duration-300 group-hover:rotate-6 sm:h-11 sm:w-11 dark:border-white/10">
            {logoFailed ? (
              <BeanEmblem />
            ) : (
              <img
                src={LOGO_SRC}
                alt="ChaiBean Emblem"
                width={44}
                height={44}
                decoding="async"
                onError={() => setLogoFailed(true)}
                className="h-full w-full object-contain p-1"
              />
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center leading-tight">
              <span className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                Chai<span className="text-brand">Bean</span>
              </span>
              <span className="ml-1.5 hidden rounded-full border border-brand/25 bg-card-elevated px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-brand sm:inline-block dark:border-white/10 dark:bg-white/5 dark:text-ink-muted">
                Cafe
              </span>
            </div>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted md:block">
              Artisan Roastery &amp; Chai
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const isOrderLink = link.to === "/booking?tab=takeaway";
            const isBookingTab = location.pathname === "/booking" && new URLSearchParams(location.search).get("tab") === "takeaway";
            const isActive =
              link.to === "/"
                ? location.pathname === "/"
                : isOrderLink
                ? isBookingTab
                : link.to === "/booking"
                ? location.pathname === "/booking" && !isBookingTab
                : location.pathname.startsWith(link.to);

            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={`relative px-4 py-2 text-sm font-semibold transition-colors duration-200 ${
                  isActive
                    ? "text-white dark:text-ink"
                    : "text-ink-muted hover:text-brand dark:hover:text-ink"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeNav"
                    // Light: amber gradient pill. Dark: deep espresso with subtle ivory tint — no gold
                    className="absolute inset-0 rounded-full bg-linear-to-r from-amber-800 to-amber-950 shadow-md shadow-amber-950/20 dark:from-card-elevated dark:to-card-elevated dark:shadow-black/40"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Takeaway Cart Link */}
          <Link
            to="/booking?tab=takeaway"
            aria-label={`Takeaway cart (${cartCount} items)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border-soft bg-card-elevated text-ink transition-all hover:scale-105 hover:border-brand/40 sm:h-10 sm:w-10 dark:bg-card dark:text-ink-muted dark:hover:text-ink"
          >
            <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-white dark:text-espresso-deep">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Book Table CTA */}
          <Link
            to="/booking"
            className="hidden items-center gap-1.5 rounded-full border border-brand/35 bg-card-elevated px-4 py-1.5 text-xs font-bold text-brand transition-all duration-200 hover:bg-brand hover:text-white lg:inline-flex dark:border-white/10 dark:bg-white/5 dark:hover:bg-card-elevated dark:hover:text-ink"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Book Table</span>
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleDark}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border-soft bg-card-elevated text-brand transition-all hover:scale-105 hover:border-brand/40 sm:h-10 sm:w-10 dark:bg-card dark:text-ink-muted dark:hover:text-ink"
          >
            <AnimatePresence mode="wait" initial={false}>
              {dark ? (
                <motion.div
                  key="sun"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Sun className="h-4 w-4 sm:h-5 sm:w-5" />
                </motion.div>
              ) : (
                <motion.div
                  key="moon"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Moon className="h-4 w-4 sm:h-5 sm:w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>

          {/* Mobile Toggle */}
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-soft bg-card-elevated text-ink transition-colors hover:text-brand md:hidden dark:bg-card dark:text-ink-muted dark:hover:text-ink"
          >
            {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* ── Mobile Slide-Down Drawer ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="mt-2 overflow-hidden rounded-2xl border border-border-soft bg-white/95 p-5 shadow-2xl backdrop-blur-2xl md:hidden dark:bg-card/96"
          >
            {/* Status Bar */}
            <div className="mb-3 flex items-center justify-between border-b border-border-soft pb-2.5 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Open Daily: {CAFE_CONFIG.openingHours.weekday}
              </span>
              <span className="font-semibold text-brand">ChaiBean Cafe</span>
            </div>

            {/* Nav Links */}
            <div className="flex flex-col gap-1.5">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(link.to);

                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setOpen(false)}
                    className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-linear-to-r from-amber-800 to-amber-950 text-white shadow-md dark:from-card-elevated dark:to-card dark:text-ink"
                        : "text-ink-muted hover:bg-card-elevated hover:text-brand dark:hover:bg-white/5 dark:hover:text-ink"
                    }`}
                  >
                    {link.label}
                  </NavLink>
                );
              })}
            </div>

            {/* Reserve CTA */}
            <div className="mt-4 border-t border-border-soft pt-3">
              <Link
                to="/booking"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 py-3 text-center text-sm font-bold text-white shadow-md transition hover:from-amber-800 hover:to-amber-950 dark:from-card-elevated dark:to-card dark:text-ink dark:border dark:border-border-soft"
              >
                <Calendar className="h-4 w-4" />
                Reserve a Table
              </Link>
            </div>

            {/* Footer row */}
            <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
              <span>Artisan Quarter, Lane 42</span>
              <a href="tel:+923001234567" className="flex items-center gap-1 text-brand hover:underline">
                <Phone className="h-3 w-3" /> Call Cafe
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}