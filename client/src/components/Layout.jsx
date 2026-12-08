// client/src/components/Layout.jsx
// Page shell: Navbar on top, page content in the middle, Footer at the bottom.
// Also owns the dark / light theme choice.
import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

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
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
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
    </div>
  );
}