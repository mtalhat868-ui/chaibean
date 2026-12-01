export function SkeletonBlock({ className = "h-4 w-full" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-amber-900/10 dark:bg-white/10 ${className}`}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-28" />
        <SkeletonBlock className="h-10 w-10 rounded-2xl" />
      </div>
      <SkeletonBlock className="h-8 w-36" />
      <SkeletonBlock className="h-3 w-44" />
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 5 }) {
  return (
    <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 space-y-3">
      <SkeletonBlock className="h-5 w-48 mb-4" />
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <SkeletonBlock key={c} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
