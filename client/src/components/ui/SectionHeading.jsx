/**
 * Editorial SectionHeading — High-contrast eyebrow (tracking 0.18em) + fluid display serif.
 */
export default function SectionHeading({
  eyebrow,
  title,
  italicWord,
  subtitle,
  align = "left",
  className = "",
}) {
  const centered = align === "center";

  return (
    <div className={`${centered ? "mx-auto text-center" : "text-left"} ${className}`}>
      {eyebrow && (
        <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-3 font-display text-[var(--text-h2)] font-semibold leading-[1.02] tracking-[-0.02em] text-ink">
        {title}
        {italicWord && (
          <>
            {" "}
            <em className="font-normal italic text-brand">{italicWord}</em>
          </>
        )}
      </h2>
      {subtitle && (
        <p
          className={`mt-4 max-w-2xl text-base leading-relaxed text-ink-muted ${
            centered ? "mx-auto" : ""
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
