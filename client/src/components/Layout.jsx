import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Preloader from "./ui/Preloader";
import CustomCursor from "./ui/CustomCursor";

const THEME_KEY = "theme";

// Saved choice first, otherwise always default to Light Mode (Morning Cream).
function getInitialDark() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved === "dark";
  } catch {
    // Storage can be blocked.
  }
  return false;
}

export default function Layout() {
  const [dark, setDark] = useState(getInitialDark);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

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

  function toggleDark() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-canvas text-ink">
      {/* Subtle tactile paper grain overlay */}
      <div className="cb-paper-grain" aria-hidden="true" />
      <Preloader />
      <CustomCursor />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg dark:focus:text-espresso-deep"
      >
        Skip to main content
      </a>

      <Navbar dark={dark} toggleDark={toggleDark} />
      <main id="main-content" className="flex-1">
        <Outlet context={{ dark, toggleDark }} />
      </main>
      <Footer dark={dark} toggleDark={toggleDark} />
    </div>
  );
}
