import { Minus, Plus } from "lucide-react";

/**
 * Accessible quantity / guest count stepper with 44px touch targets.
 */
export default function Stepper({
  value,
  onDecrement,
  onIncrement,
  min = 0,
  max = 99,
  label = "Quantity",
  size = "md",
  className = "",
}) {
  const isCompact = size === "sm";
  const btnClass = isCompact
    ? "flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-surface-2 active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
    : "flex h-11 w-11 items-center justify-center rounded-full border border-border-soft bg-surface text-ink transition hover:border-brand hover:text-brand active:scale-95 disabled:opacity-35 disabled:pointer-events-none";

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full ${
        isCompact ? "border border-border-soft bg-surface p-0.5 shadow-[var(--shadow-xs)]" : ""
      } ${className}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
        className={btnClass}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className={`min-w-[2ch] text-center font-semibold tabular-nums text-ink ${
          isCompact ? "px-1 text-xs" : "px-2 font-display text-xl"
        }`}
      >
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
        className={btnClass}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
