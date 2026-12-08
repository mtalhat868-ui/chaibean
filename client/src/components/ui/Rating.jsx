import { Star } from "lucide-react";

/**
 * Consistent Saffron Star Rating row.
 */
export default function Rating({ value = 5, max = 5, size = "sm", className = "" }) {
  const iconSize = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={`Rated ${value} out of ${max} stars`}
    >
      {Array.from({ length: max }).map((_, idx) => {
        const filled = idx < Math.round(value);
        return (
          <Star
            key={idx}
            className={`${iconSize} ${
              filled
                ? "fill-saffron text-saffron"
                : "text-border-mid"
            }`}
            strokeWidth={1.5}
          />
        );
      })}
    </div>
  );
}
