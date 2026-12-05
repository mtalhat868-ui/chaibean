export default function Card({
  as: Component = "div",
  elevated = false,
  className = "",
  children,
  ...props
}) {
  return (
    <Component
      className={`rounded-2xl border border-border-soft shadow-card ${
        elevated ? "bg-card-elevated" : "bg-card"
      } ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
