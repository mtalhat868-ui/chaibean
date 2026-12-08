import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

/**
 * Brief (< 1s) branded preloader: steam rising from an artisan cup.
 * Runs once per session and never blocks interaction if reduced motion is enabled.
 */
export default function Preloader() {
  const [visible, setVisible] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      if (sessionStorage.getItem("cb-preloaded")) return false;
      return true;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem("cb-preloaded", "1");
      } catch {
        // ignore
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-canvas pointer-events-none"
          aria-hidden="true"
        >
          <div className="relative flex flex-col items-center">
            {/* Rising steam wisps */}
            <svg width="64" height="56" viewBox="0 0 64 56" fill="none" className="-mb-2">
              <path
                d="M22 46 C18 34, 28 24, 22 10"
                stroke="var(--cb-brand)"
                strokeWidth="2"
                strokeLinecap="round"
                className="animate-steam-1"
              />
              <path
                d="M32 48 C28 32, 38 22, 32 6"
                stroke="var(--cb-saffron)"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="animate-steam-2"
              />
              <path
                d="M42 46 C38 34, 48 24, 42 12"
                stroke="var(--cb-brand)"
                strokeWidth="1.8"
                strokeLinecap="round"
                className="animate-steam-3"
              />
            </svg>

            {/* Minimalist cup mark */}
            <svg width="56" height="44" viewBox="0 0 56 44" fill="none">
              <path
                d="M10 10 H40 V22 C40 31.5 33 38 25 38 C17 38 10 31.5 10 22 V10 Z"
                stroke="var(--cb-ink)"
                strokeWidth="2.2"
                fill="var(--cb-surface-2)"
              />
              <path
                d="M40 14 H44 C48 14 50 17 50 20.5 C50 24 48 27 44 27 H40"
                stroke="var(--cb-ink)"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <line
                x1="6"
                y1="42"
                x2="44"
                y2="42"
                stroke="var(--cb-brand)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>

            <span className="mt-4 font-display text-lg font-semibold tracking-tight text-ink">
              Chai<span className="text-brand">Bean</span>
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
