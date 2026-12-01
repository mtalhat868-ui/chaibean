const STATUS_STYLES = {
  pending: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/25",
  confirmed: "bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/25",
  completed: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/25",
  active: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/25",
  rejected: "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/25",
  cancelled: "bg-stone-500/15 text-stone-700 dark:text-stone-300 border-stone-500/25",
  returned: "bg-violet-500/15 text-violet-800 dark:text-violet-300 border-violet-500/25",
  expired: "bg-stone-500/15 text-stone-700 dark:text-stone-400 border-stone-500/25",
  revoked: "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/25",
};

export default function Badge({ status = "pending", children, className = "" }) {
  const key = String(status).toLowerCase();
  const tone = STATUS_STYLES[key] || STATUS_STYLES.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize tracking-wide ${tone} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {children || status}
    </span>
  );
}
