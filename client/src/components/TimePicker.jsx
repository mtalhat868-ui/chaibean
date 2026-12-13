import { useState, useRef, useEffect } from "react";
import { Clock, Check, ChevronDown, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useCafeConfig } from "../lib/cafeConfig";

// Curated popular cafe reservation time slots (within 08:00 - 22:30)
const POPULAR_SLOTS = [
  { label: "08:30 AM", value: "08:30", period: "Morning" },
  { label: "10:00 AM", value: "10:00", period: "Morning" },
  { label: "11:30 AM", value: "11:30", period: "Morning" },
  { label: "01:00 PM", value: "13:00", period: "Afternoon" },
  { label: "02:30 PM", value: "14:30", period: "Afternoon" },
  { label: "04:00 PM", value: "16:00", period: "Afternoon" },
  { label: "05:30 PM", value: "17:30", period: "Evening" },
  { label: "07:00 PM", value: "19:00", period: "Evening" },
  { label: "08:30 PM", value: "20:30", period: "Evening" },
  { label: "10:00 PM", value: "22:00", period: "Night" },
  { label: "10:30 PM", value: "22:30", period: "Night" },
];

const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0")
);

function format12Hour(time24) {
  if (!time24) return "Select Time";
  const [hStr, mStr] = time24.split(":");
  let h = parseInt(hStr, 10);
  const m = mStr || "00";
  if (isNaN(h)) return "Select Time";
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h.toString().padStart(2, "0")}:${m} ${suffix}`;
}

// "19:30" -> { hour: 7, minute: "30", period: "PM" }
function splitTime(time24) {
  const [hStr, mStr] = (time24 || "19:00").split(":");
  const h = parseInt(hStr, 10);
  const safeH = Number.isNaN(h) ? 19 : h;
  return {
    hour: safeH % 12 || 12,
    minute: mStr || "00",
    period: safeH >= 12 ? "PM" : "AM",
  };
}

// (7, "30", "PM") -> "19:30"
function joinTime(hour, minute, period) {
  let h = Number(hour) % 12;
  if (period === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${minute}`;
}

export default function TimePicker({ value, onChange, id = "time-picker", error }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const { hours } = useCafeConfig();
  const win = hours?.weekday || { open: "08:00", lastBooking: "22:30", label: "08:00 AM – 11:00 PM", lastBookingLabel: "10:30 PM" };
  const availableSlots = POPULAR_SLOTS.filter((s) => s.value >= win.open && s.value <= win.lastBooking);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (slotValue) => {
    onChange({ target: { name: "time", value: slotValue } });
    setIsOpen(false);
  };

  const currentDisplay = format12Hour(value);

  // Custom time (hour, minute, AM/PM)
  const custom = splitTime(value);
  const minuteOptions = MINUTES.includes(custom.minute)
    ? MINUTES
    : [...MINUTES, custom.minute].sort();
  const updateCustom = (hour, minute, period) =>
    onChange({
      target: { name: "time", value: joinTime(hour, minute, period) },
    });
  const selectClass =
    "rounded-lg border border-amber-900/20 bg-white px-2 py-1 text-xs font-semibold text-ink outline-none focus:border-amber-700 dark:border-gold/30 dark:bg-[#120703] dark:text-cream";

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Trigger Button with Coffee-Shop Theming */}
      <button
        type="button"
        id={id}
        onClick={() => setIsOpen(!isOpen)}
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
            <Clock className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted dark:text-cream/50">
              Reservation Time
            </span>
            <span className="block text-sm font-bold text-ink dark:text-cream">
              {currentDisplay}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 text-stone-400 transition-transform duration-200 dark:text-cream/50 ${
            isOpen ? "rotate-180 text-amber-700 dark:text-gold" : ""
          }`}
        />
      </button>

      {/* Dropdown Menu Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-2xl border border-amber-900/20 bg-white p-3 sm:p-3.5 shadow-2xl backdrop-blur-xl dark:border-gold/30 dark:bg-[#1a0c06]"
          >
            {/* Header */}
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-900/10 pb-2 dark:border-gold/15">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-gold">
                <Sparkles className="h-3.5 w-3.5" />
                Select Table Slot
              </span>
              <span className="text-xs text-ink-muted dark:text-cream/50">
                Last booking {win.lastBookingLabel || "10:30 PM"}
              </span>
            </div>

            {/* Curated Popular Slots Grid */}
            <div className="space-y-2">
              {["Morning", "Afternoon", "Evening", "Night"].map((period) => {
                const slots = availableSlots.filter((s) => s.period === period);
                if (slots.length === 0) return null;
                return (
                  <div key={period}>
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-cream/40">
                      {period}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {slots.map((slot) => {
                        const isSelected = value === slot.value;
                        return (
                          <button
                            key={slot.value}
                            type="button"
                            onClick={() => handleSelect(slot.value)}
                            className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-xs font-semibold transition-all ${
                              isSelected
                                ? "bg-linear-to-r from-amber-700 to-amber-900 text-white shadow-md dark:from-gold dark:to-caramel dark:text-espresso"
                                : "border border-amber-900/10 bg-amber-50/50 text-ink hover:border-amber-600 hover:bg-amber-100 dark:border-gold/20 dark:bg-[#24120a] dark:text-cream/80 dark:hover:bg-gold/15"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 shrink-0" />}
                            <span>{slot.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom time: hour, minute, AM/PM */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/10 pt-2.5 text-xs dark:border-gold/15">
              <span className="text-ink-muted dark:text-cream/60">Custom time:</span>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Hour"
                  value={custom.hour}
                  onChange={(e) =>
                    updateCustom(e.target.value, custom.minute, custom.period)
                  }
                  className={selectClass}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}
                    </option>
                  ))}
                </select>
                <span className="font-bold text-ink dark:text-cream">:</span>
                <select
                  aria-label="Minute"
                  value={custom.minute}
                  onChange={(e) =>
                    updateCustom(custom.hour, e.target.value, custom.period)
                  }
                  className={selectClass}
                >
                  {minuteOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="AM or PM"
                  value={custom.period}
                  onChange={(e) =>
                    updateCustom(custom.hour, custom.minute, e.target.value)
                  }
                  className={selectClass}
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}