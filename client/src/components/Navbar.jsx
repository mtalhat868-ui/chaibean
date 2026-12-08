import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Menu as MenuIcon, X, Calendar, Phone, ShoppingBag, ArrowUpRight } from "lucide-react";
import { CAFE_CONFIG } from "../lib/cafeConfig";
import { getCartCount, readCart } from "../lib/cartStorage";
import ThemeToggle from "./ui/ThemeToggle";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/booking", label: "Booking" },
  { to: "/about", label: "Our Story" },
];

/**
 * Clean minimalist vector mark (espresso bean + tea leaf) legible at 24px-36px.
 */
function ChaiBeanMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="16" cy="16" r="14.5" stroke="var(--cb-border-mid)" strokeWidth="1.2" />
      <g transform="rotate(-24 15 17)">
        <ellipse cx="15" cy="17" rx="7.5" ry="5.2" fill="var(--cb-ink)" />
        <path
          d="M8.5 17 C12 14.8 14 19.2 15 17 C16 14.8 18 19.2 21.5 17"
          stroke="var(--cb-base)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M19 13 C19.5 7.8 23.5 5.5 27 5.2 C27.2 9.5 24.5 12.8 19 13 Z"
        fill="var(--cb-brand)"
      />
    </svg>
  );
}

export default function Navbar({ dark, toggleDark }) {
  const [openRoute, setOpenRoute] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [cartCount, setCartCount] = useState(() => getCartCount(readCart()));
  const lastScrollY = useRef(0);
  const drawerRef = useRef(null);
  const toggleBtnRef = useRef(null);

  const location = useLocation();
  const currentRoute = `${location.pathname}${location.search}`;
  const open = openRoute === currentRoute;

  const setOpen = (next) => {
    setOpenRoute((prev) => {
      const resolved = typeof next === "function" ? next(prev === currentRoute) : next;
      return resolved ? currentRoute : null;
    });
  };

  // Sync takeaway cart count
  useEffect(() => {
    const sync = () => setCartCount(getCartCount(readCart()));
    window.addEventListener("chaibean-cart-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("chaibean-cart-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Scroll behavior: shrink & blur on scroll, hide on scroll-down, reveal on scroll-up
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (open) {
        setHidden(false);
        lastScrollY.current = y;
        return;
      }
      if (y > 140 && y > lastScrollY.current + 6) {
        setHidden(true);
      } else if (y < lastScrollY.current - 6 || y <= 80) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  // Focus trap + Escape for full-screen mobile overlay
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawer = drawerRef.current;
    const focusables = drawer
      ? Array.from(
          drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
        )
      : [];
    if (focusables.length > 0) focusables[0].focus();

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
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleLogoClick = () => {
    setOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: location.pathname === "/" ? "smooth" : "auto" });
  };

  return (
    <>
      <motion.header
        initial={{ y: -64, opacity: 0 }}
        animate={{ y: hidden ? -96 : 0, opacity: hidden ? 0 : 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-3 z-50 mx-auto w-[94%] max-w-6xl sm:top-4"
      >
        <nav
          aria-label="Primary navigation"
          className={`flex h-14 items-center justify-between rounded-full border px-3.5 transition-all duration-300 sm:px-5 ${
            scrolled
              ? "border-[var(--cb-glass-border)] bg-[var(--cb-glass-bg)] shadow-[var(--shadow-md)] backdrop-blur-2xl"
              : "border-[var(--cb-glass-border)] bg-[var(--cb-glass-bg)] shadow-[var(--shadow-xs)] backdrop-blur-xl"
          }`}
        >
          {/* Logo Mark + Two-Tone Wordmark */}
          <Link
            to="/"
            onClick={handleLogoClick}
            className="group flex items-center gap-2.5 pl-1 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-full"
            aria-label="ChaiBean Home"
          >
            <ChaiBeanMark />
            <span className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
              Chai<span className="text-brand">Bean</span>
            </span>
          </Link>

          {/* Desktop Centered Pill Nav */}
          <div className="hidden items-center gap-1 rounded-full border border-border-soft bg-surface/50 p-1 md:flex">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(link.to);

              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors duration-200 ${
                    isActive
                      ? "text-white dark:text-espresso-deep"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNav"
                      className="absolute inset-0 rounded-full bg-brand shadow-[var(--shadow-xs)]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </NavLink>
              );
            })}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {cartCount > 0 && (
              <Link
                to="/booking?tab=takeaway"
                aria-label={`Takeaway bag with ${cartCount} items`}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface/80 text-ink transition hover:border-brand/50 hover:text-brand"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} />
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white dark:text-espresso-deep">
                  {cartCount}
                </span>
              </Link>
            )}

            <Link
              to="/booking"
              className="hidden items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white shadow-[var(--shadow-xs)] transition-all hover:bg-brand-deep active:scale-95 lg:inline-flex dark:text-espresso-deep"
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Reserve</span>
            </Link>

            <ThemeToggle dark={dark} toggleDark={toggleDark} />

            {/* Mobile Menu Button */}
            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setOpen(!open)}
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={open}
              aria-controls="mobile-nav-overlay"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border-soft bg-surface/80 text-ink transition hover:border-brand/40 md:hidden"
            >
              {open ? <X className="h-5 w-5" strokeWidth={1.75} /> : <MenuIcon className="h-5 w-5" strokeWidth={1.75} />}
            </button>
          </div>
        </nav>
      </motion.header>

      {/* Full-Screen Editorial Mobile Menu Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav-overlay"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[70] flex flex-col justify-between bg-canvas/96 px-6 pb-8 pt-24 backdrop-blur-2xl md:hidden"
          >
            {/* Top Bar inside Overlay */}
            <div className="flex items-center justify-between border-b border-border-soft pb-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                <span className="h-2 w-2 rounded-full bg-cardamom animate-pulse" />
                Open Daily · {CAFE_CONFIG.openingHours.weekday}
              </span>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  toggleBtnRef.current?.focus();
                }}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border-soft bg-surface text-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Giant Serif Links with Staggered Reveal */}
            <nav className="my-auto flex flex-col gap-3" aria-label="Mobile links">
              {NAV_LINKS.map((link, idx) => {
                const isActive =
                  link.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(link.to);

                return (
                  <motion.div
                    key={link.to}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * idx, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <NavLink
                      to={link.to}
                      onClick={() => setOpen(false)}
                      className={`group flex items-baseline justify-between py-2 font-display text-4xl font-semibold tracking-tight transition-colors ${
                        isActive ? "text-brand italic" : "text-ink hover:text-brand"
                      }`}
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-6 w-6 opacity-40 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
                    </NavLink>
                  </motion.div>
                );
              })}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="mt-2 flex gap-5 pt-2 text-sm font-medium text-ink-muted"
              >
                <Link to="/track" onClick={() => setOpen(false)} className="hover:text-brand">
                  Track Order
                </Link>
                <Link to="/report" onClick={() => setOpen(false)} className="hover:text-brand">
                  Feedback
                </Link>
              </motion.div>
            </nav>

            {/* Bottom Pinned Reserve CTA & Cafe Details */}
            <div className="space-y-4 border-t border-border-soft pt-5">
              <Link
                to="/booking"
                onClick={() => setOpen(false)}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-[var(--cb-brand)] to-[var(--cb-brand-deep)] text-sm font-semibold text-white shadow-[var(--shadow-md)] dark:text-espresso-deep"
              >
                <Calendar className="h-4 w-4" strokeWidth={1.75} />
                <span>Reserve a Table</span>
              </Link>
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Artisan Quarter, Lane 42</span>
                <a
                  href={`tel:${CAFE_CONFIG.phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Call Cafe</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
