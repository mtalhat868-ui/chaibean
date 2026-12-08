import { useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon } from "lucide-react";

/**
 * ThemeToggle with sun/moon morph and circular View Transitions API reveal.
 */
export default function ThemeToggle({ dark, toggleDark, className = "" }) {
  const btnRef = useRef(null);

  const handleClick = (e) => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (
      !prefersReduced &&
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      btnRef.current
    ) {
      const rect = btnRef.current.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = document.startViewTransition(() => {
        toggleDark();
      });

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 520,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    } else {
      toggleDark();
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      aria-label={dark ? "Switch to Morning Cream light theme" : "Switch to Midnight Roast dark theme"}
      title={dark ? "Morning Cream (Light)" : "Midnight Roast (Dark)"}
      className={`flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface/80 text-brand transition-all duration-200 hover:scale-105 hover:border-brand/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {dark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="flex items-center justify-center"
          >
            <Sun className="h-4 w-4" strokeWidth={1.75} />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 90, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -90, scale: 0.6, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="flex items-center justify-center"
          >
            <Moon className="h-4 w-4" strokeWidth={1.75} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
