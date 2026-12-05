import Container from "./Container";

export default function Section({
  id,
  eyebrow,
  title,
  subtitle,
  align = "center",
  className = "",
  containerClassName = "",
  children,
}) {
  const isCentered = align === "center";

  return (
    <section id={id} className={`py-16 sm:py-24 ${className}`}>
      <Container className={containerClassName}>
        {(eyebrow || title || subtitle) && (
          <div className={isCentered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
            {eyebrow && (
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-3 text-base leading-relaxed text-ink-muted">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}
