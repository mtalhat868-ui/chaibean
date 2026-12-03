import { useState, useRef, useEffect } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(n) {
  return String(n).padStart(2, "0");
}

// All dates are plain "YYYY-MM-DD" strings in the visitor's local time (no UTC shifts).
function toKey(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function parseKey(key) {
  if (!key) return null;
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return null;
  return { year, month: month - 1, day };
}

function todayKey() {
  const now = new Date();
  return toKey(now.getFullYear(), now.getMonth(), now.getDate());
}

function addDaysKey(key, days) {
  const p = parseKey(key);
  const next = new Date(p.year, p.month, p.day + days);
  return toKey(next.getFullYear(), next.getMonth(), next.getDate());
}

function formatDisplay(key) {
  const p = parseKey(key);
  if (!p) return "Select Date";
  return new Date(p.year, p.month, p.day).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function DatePicker({
  value,
  onChange,
  id = "date-picker",
  error,
  min,
}) {
  const minKey = min || todayKey();
  const today = todayKey();

  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState(() => {
    const start = parseKey(value) || parseKey(minKey);
    return { year: start.year, month: start.month };
  });
  const containerRef = useRef(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      document.addEventListener("keydown", handleKey);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  function toggleOpen() {
    if (!isOpen) {
      // Show the month of the chosen date (or the first allowed month)
      const start = parseKey(value) || parseKey(minKey);
      setView({ year: start.year, month: start.month });
    }
    setIsOpen((open) => !open);
  }

  function selectDate(key) {
    onChange({ target: { name: "date", value: key } });
    setIsOpen(false);
  }

  function shiftMonth(delta) {
    setView((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const minParts = parseKey(minKey);
  const prevDisabled =
    view.year * 12 + view.month <= minParts.year * 12 + minParts.month;

  const firstWeekday = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const tomorrow = addDaysKey(today, 1);

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Trigger button */}
      <button
        type="button"
        id={id}
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`group flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-medium transition-all duration-200 outline-none ${
          error
            ? "border-rose-500 ring-1 ring-rose-500/30"
            : isOpen
            ? "border-amber-700 ring-2 ring-amber-600/25 dark:border-gold dark:ring-gold/30"
            : "border-amber-900/15 bg-white hover:border-amber-700 hover:bg-amber-50/50 dark:border-gold/25 dark:bg-[#180B06] dark:hover:border-gold dark:hover:bg-[#200e08]"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900 transition-colors group-hover:bg-amber-200/80 dark:bg-gold/20 dark:text-gold">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-cream/50">
              Date of Visit
            </span>
            <span className="block text-sm font-bold text-stone-900 dark:text-cream">
              {formatDisplay(value)}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 text-stone-400 transition-transform duration-200 dark:text-cream/50 ${
            isOpen ? "rotate-180 text-amber-700 dark:text-gold" : ""
          }`}
        />
      </button>

      {/* Calendar popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            role="dialog"
            aria-label="Choose a date"
            className="absolute left-0 right-0 z-50 mt-2 rounded-3xl border border-amber-900/20 bg-white p-3.5 sm:p-5 shadow-2xl backdrop-blur-xl dark:border-gold/30 dark:bg-[#1a0c06]"
          >
            {/* Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/10 pb-3 dark:border-gold/15">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                Pick Your Day
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => selectDate(today)}
                  disabled={today < minKey}
                  className="rounded-full border border-amber-900/15 bg-amber-50/60 px-2.5 py-1 text-[11px] font-semibold text-stone-800 transition hover:border-amber-600 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gold/20 dark:bg-[#24120a] dark:text-cream/80 dark:hover:bg-gold/15"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => selectDate(tomorrow)}
                  disabled={tomorrow < minKey}
                  className="rounded-full border border-amber-900/15 bg-amber-50/60 px-2.5 py-1 text-[11px] font-semibold text-stone-800 transition hover:border-amber-600 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gold/20 dark:bg-[#24120a] dark:text-cream/80 dark:hover:bg-gold/15"
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* Month navigation */}
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                disabled={prevDisabled}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-gold dark:hover:bg-gold/15"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold text-stone-900 dark:text-cream">
                {MONTH_NAMES[view.month]} {view.year}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-amber-900 transition hover:bg-amber-100 dark:text-gold dark:hover:bg-gold/15"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday names */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((name) => (
                <span
                  key={name}
                  className="py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 dark:text-cream/40"
                >
                  {name}
                </span>
              ))}
            </div>

            {/* Days */}
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((day, index) => {
                if (day === null) return <span key={`blank-${index}`} />;

                const key = toKey(view.year, view.month, day);
                const isPast = key < minKey;
                const isSelected = key === value;
                const isToday = key === today;

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={isPast}
                    onClick={() => selectDate(key)}
                    aria-pressed={isSelected}
                    aria-label={formatDisplay(key)}
                    className={`flex aspect-square items-center justify-center rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-linear-to-r from-amber-700 to-amber-900 text-white shadow-md dark:from-gold dark:to-caramel dark:text-espresso"
                        : isPast
                        ? "cursor-not-allowed text-stone-300 dark:text-cream/20"
                        : isToday
                        ? "border border-amber-700 bg-amber-50/70 text-amber-900 hover:bg-amber-100 dark:border-gold dark:bg-transparent dark:text-gold dark:hover:bg-gold/15"
                        : "text-stone-800 hover:bg-amber-100 dark:text-cream/80 dark:hover:bg-gold/15"
                    }`}
                  >
                    {isSelected ? <Check className="h-3.5 w-3.5" /> : day}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}