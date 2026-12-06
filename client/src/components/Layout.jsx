// client/src/components/Layout.jsx
// Page shell: Navbar on top, page content in the middle, Footer at the bottom.
// Also owns the dark / light theme choice.
import { useState, useEffect } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { ShoppingBag, Calendar, Phone } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { CAFE_CONFIG } from "../lib/cafeConfig";

const THEME_KEY = "theme";

// Saved choice first, otherwise always default to Light Mode (even in Incognito).
function getInitialDark() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved === "dark";
  } catch {
    // Storage can be blocked. Use the default below.
  }
  return false;
}

export default function Layout() {
  const [dark, setDark] = useState(getInitialDark);
  const { pathname, hash } = useLocation();

  // Add or remove the "dark" class on the page when the theme changes.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Ensure every page navigation or reload starts at the top hero section (unless targeting a specific #hash)
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash]);

  // Called by the Navbar toggle. Saves only when the visitor chooses.
  function toggleDark() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // Ignore: the choice just will not be remembered.
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-base text-ink pb-16 md:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg dark:focus:text-espresso-deep"
      >
        Skip to main content
      </a>
      <Navbar dark={dark} toggleDark={toggleDark} />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />

      {/* Mobile Sticky Bottom Action Bar */}
      <nav
        aria-label="Quick actions"
        className="fixed bottom-0 inset-x-0 z-40 flex items-center justify-around border-t border-border-soft bg-white/95 px-2 py-2 backdrop-blur-lg md:hidden dark:bg-card/95"
      >
        <Link
          to="/booking?tab=takeaway"
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-linear-to-r from-amber-700 to-amber-900 mx-1 px-3 text-xs font-bold text-white shadow-sm dark:from-gold dark:to-caramel dark:text-espresso"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Order</span>
        </Link>
        <Link
          to="/booking"
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-border-soft bg-card-elevated mx-1 px-3 text-xs font-bold text-ink"
        >
          <Calendar className="h-4 w-4 text-brand" />
          <span>Book</span>
        </Link>
        <a
          href={`tel:${CAFE_CONFIG.phone.replace(/\s+/g, "")}`}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-border-soft bg-card mx-1 px-3 text-xs font-bold text-ink"
        >
          <Phone className="h-4 w-4 text-brand" />
          <span>Call</span>
        </a>
      </nav>
    </div>
  );
}