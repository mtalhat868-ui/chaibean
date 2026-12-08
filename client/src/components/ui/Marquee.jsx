/**
 * Infinite Editorial Marquee Band with Coffee-Bean SVG Separators.
 */
function BeanSeparator() {
  return (
    <svg
      width="18"
      height="12"
      viewBox="0 0 24 16"
      fill="none"
      aria-hidden="true"
      className="mx-6 inline-block shrink-0 text-brand opacity-75"
    >
      <ellipse cx="12" cy="8" rx="10.5" ry="6.5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.5 8 C8 6 10 10 12 8 C14 6 16 10 20.5 8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Marquee({
  items = [
    "Single-Origin Assam",
    "9-Bar Espresso",
    "Baked Fresh Every Dawn",
    "Vinyl Evenings",
  ],
  className = "",
}) {
  const track = (
    <div className="flex shrink-0 items-center">
      {items.map((text, idx) => (
        <span key={idx} className="inline-flex items-center whitespace-nowrap">
          <span
            className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-transparent select-none"
            style={{
              WebkitTextStroke: "1px var(--cb-brand)",
            }}
          >
            {text}
          </span>
          <BeanSeparator />
        </span>
      ))}
    </div>
  );

  return (
    <div
      className={`craft-marquee-wrapper relative w-full overflow-hidden border-y border-border-soft bg-surface-2/60 py-5 sm:py-6 ${className}`}
      aria-label="Roastery highlights"
    >
      <div className="animate-craft-marquee flex w-max">
        {track}
        {track}
      </div>
    </div>
  );
}
