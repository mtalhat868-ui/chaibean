import { forwardRef, useId } from "react";

/**
 * 52px tall floating-label input with copper focus ring and inline error display.
 */
const FloatingInput = forwardRef(function FloatingInput(
  {
    id,
    label,
    error,
    icon: Icon,
    type = "text",
    value = "",
    className = "",
    ...props
  },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;
  const hasValue = String(value ?? "").length > 0;

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted transition-colors peer-focus:text-brand"
          />
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          value={value}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`peer h-[54px] w-full rounded-[14px] border bg-surface text-sm font-medium text-ink outline-none transition-all duration-200 ${
            Icon ? "pl-11 pr-4" : "px-4"
          } pt-5 pb-1.5 ${
            error
              ? "border-danger focus:ring-2 focus:ring-danger/20"
              : "border-border-soft focus:border-brand focus:ring-2 focus:ring-brand/20"
          }`}
          {...props}
        />
        <label
          htmlFor={inputId}
          className={`pointer-events-none absolute transition-all duration-200 ${
            Icon ? "left-11" : "left-4"
          } ${
            hasValue
              ? "top-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand"
              : "top-1/2 -translate-y-1/2 text-sm font-medium text-ink-muted peer-focus:top-1.5 peer-focus:translate-y-0 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-wider peer-focus:text-brand"
          }`}
        >
          {label}
        </label>
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export default FloatingInput;
