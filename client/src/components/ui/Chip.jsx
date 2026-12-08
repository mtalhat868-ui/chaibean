/**
 * Reusable interactive pill chip for filters, time slots, and quick selections.
 */
export default function Chip({
  active = false,
  disabled = false,
  onClick,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        active
          ? "bg-brand text-white shadow-[var(--shadow-xs)] dark:text-espresso-deep"
          : "border border-border-soft bg-surface text-ink-muted hover:border-brand/40 hover:text-ink"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
