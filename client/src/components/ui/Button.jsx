import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

export const Button = forwardRef(function Button(
  {
    to,
    children,
    variant = "primary",
    size = "md",
    isLoading = false,
    disabled = false,
    className = "",
    leftIcon,
    rightIcon,
    type = "button",
    ...props
  },
  ref
) {
  const baseStyles =
    "inline-flex items-center justify-center font-bold tracking-wide uppercase transition-all duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

  const sizeStyles = {
    sm: "min-h-[36px] px-3.5 py-1.5 text-xs rounded-xl gap-1.5",
    md: "min-h-[44px] px-5 py-2.5 text-xs sm:text-sm rounded-2xl gap-2",
    lg: "min-h-[52px] px-7 py-3.5 text-sm sm:text-base rounded-2xl gap-2.5",
    icon: "min-h-[44px] min-w-[44px] p-2.5 rounded-2xl",
  };

  const variantStyles = {
    primary:
      "bg-gradient-to-r from-amber-800 to-amber-950 text-white shadow-md shadow-amber-950/20 hover:-translate-y-0.5 hover:from-amber-900 hover:to-[#24140e] hover:shadow-lg focus-visible:ring-amber-700 dark:from-[#C8956A] dark:to-[#A77545] dark:text-[#0D0906] dark:shadow-black/30 dark:hover:from-[#D4A276] dark:hover:to-[#B88655] dark:focus-visible:ring-[#c4956a]",
    secondary:
      "bg-stone-100 text-stone-800 hover:bg-stone-200 border border-stone-200 focus-visible:ring-amber-700 dark:bg-[#1A130E] dark:text-[#F5F0E8] dark:border-white/10 dark:hover:bg-[#221A14] dark:focus-visible:ring-[#c4956a]",
    outline:
      "border border-amber-900/20 text-amber-900 hover:bg-amber-900/5 focus-visible:ring-amber-700 dark:border-[#C4956A]/30 dark:text-[#C4956A] dark:hover:bg-[#C4956A]/10 dark:focus-visible:ring-[#c4956a]",
    ghost:
      "text-stone-700 hover:bg-stone-100 focus-visible:ring-amber-700 dark:text-[#A69587] dark:hover:bg-white/5 dark:hover:text-[#F5F0E8] dark:focus-visible:ring-[#c4956a]",
    danger:
      "bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-500 dark:bg-rose-700 dark:hover:bg-rose-800",
  };

  const classes = `${baseStyles} ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.primary} ${className}`;

  const content = (
    <>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={classes}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;
