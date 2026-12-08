import { forwardRef, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

/**
 * ChaiBean Button — Supports primary, ghost, outline, secondary, danger, icon variants
 * and an optional subtle magnetic hover pull on pointer devices.
 */
export const Button = forwardRef(function Button(
  {
    to,
    children,
    variant = "primary",
    size = "md",
    isLoading = false,
    disabled = false,
    magnetic = false,
    className = "",
    leftIcon,
    rightIcon,
    type = "button",
    onMouseMove,
    onMouseLeave,
    style,
    ...props
  },
  ref
) {
  const innerRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (magnetic && !disabled && !isLoading) {
      const el = innerRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.16;
        setOffset({ x, y });
      }
    }
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e) => {
    if (magnetic) setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  const baseStyles =
    "group inline-flex items-center justify-center font-semibold tracking-wide transition-all duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas";

  const sizeStyles = {
    sm: "min-h-[38px] px-4 py-1.5 text-xs rounded-full gap-1.5",
    md: "min-h-[44px] px-6 py-2.5 text-sm rounded-full gap-2",
    lg: "min-h-[52px] px-8 py-3.5 text-sm sm:text-base rounded-full gap-2.5",
    icon: "min-h-[44px] min-w-[44px] p-2.5 rounded-full",
  };

  const variantStyles = {
    primary:
      "bg-linear-to-r from-[var(--cb-brand)] to-[var(--cb-brand-deep)] text-white shadow-[var(--shadow-sm)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] dark:text-[#0E0907] dark:font-bold",
    secondary:
      "bg-surface-2 text-ink border border-border-soft hover:border-border-mid hover:bg-surface",
    outline:
      "border border-border-mid text-ink bg-transparent hover:bg-surface-2/70 hover:border-brand",
    ghost:
      "border border-border-soft bg-surface/65 text-ink backdrop-blur-md hover:border-brand/50 hover:bg-surface",
    danger:
      "bg-danger text-white shadow-sm hover:opacity-90",
  };

  const classes = `${baseStyles} ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.primary} ${className}`;

  const mergedStyle = magnetic
    ? {
        ...style,
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: offset.x === 0 && offset.y === 0 ? "transform 0.35s var(--ease-expo)" : "transform 0.08s linear",
      }
    : style;

  const setRefs = (node) => {
    innerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const content = (
    <>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && (
        <span className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
          {rightIcon}
        </span>
      )}
    </>
  );

  if (to) {
    return (
      <Link
        ref={setRefs}
        to={to}
        className={classes}
        style={mergedStyle}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        {...props}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={setRefs}
      type={type}
      disabled={disabled || isLoading}
      className={classes}
      style={mergedStyle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;
