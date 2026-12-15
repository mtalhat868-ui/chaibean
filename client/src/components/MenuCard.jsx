import { motion } from "motion/react";
import { Coffee, Leaf, UtensilsCrossed, Percent, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";

export default function MenuCard({ item, index = 0, onOrder, onShowNotes }) {
  const imageUrl = getProductImage(item);
  const isChai = (item.category || "").toLowerCase() === "chai";
  const isAvailable = item.isAvailable !== false;
  const hasDiscount = Number(item.discountPercentage) > 0 && Number(item.discountedPrice) > 0;
  const displayPrice = hasDiscount ? item.discountedPrice : item.price;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300 ${
        isAvailable
          ? "border-border-soft bg-card shadow-sm hover:-translate-y-1 hover:border-brand/40 hover:shadow-xl"
          : "border-border-soft bg-card-elevated/60 opacity-75"
      }`}
    >
      {/* High-Resolution Product Image with Consistent Aspect Ratio */}
      <div className="relative aspect-[4/3] sm:aspect-16/10 w-full overflow-hidden bg-black/10">
        <img
          src={imageUrl}
          alt={item.name}
          width={800}
          height={500}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => handleImageFallback(e, `${item?.name || ""} ${item?.category || ""}`)}
          className={`h-full w-full object-cover transition-transform duration-700 ${
            isAvailable ? "group-hover:scale-[1.08]" : "grayscale-40"
          }`}
        />

        {/* Live Price Badge */}
        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-amber-900 px-3.5 py-1 text-xs font-bold text-white shadow-md dark:bg-gold dark:text-espresso">
          {hasDiscount && (
            <span className="line-through opacity-75 text-xs">
              Rs {Number(item.price)}
            </span>
          )}
          <span>Rs {Number(displayPrice)}</span>
        </div>

        {/* Category Pill */}
        <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-black/10 bg-white/90 px-3 py-0.5 text-xs font-semibold text-stone-800 backdrop-blur-md dark:border-white/20 dark:bg-black/75 dark:text-ink">
          {isChai ? <Leaf className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> : <Coffee className="h-3 w-3 text-brand" />}
          <span>{item.category}</span>
        </div>

        {/* Discount Tag */}
        {hasDiscount && isAvailable && (
          <div className="absolute left-3.5 bottom-3.5 inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white shadow-md">
            <Percent className="h-3 w-3" />
            <span>{item.discountPercentage}% OFF</span>
          </div>
        )}

        {/* Sold Out Overlay */}
        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[2px]">
            <span className="rounded-full bg-red-600/90 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg">
              Sold Out Today
            </span>
          </div>
        )}

        {/* Hover Action */}
        {isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 backdrop-blur-[2px] transition-all duration-300 group-hover:opacity-100">
            {onOrder ? (
              <button
                type="button"
                onClick={() => onOrder(item)}
                className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                <span>Order This</span>
              </button>
            ) : (
              <Link
                to="/booking"
                state={{ prefillNote: `Table order for: ${item.name} (Rs ${displayPrice})` }}
                className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
              >
                <UtensilsCrossed className="h-3.5 w-3.5" />
                <span>Order with Table</span>
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Card Content & Details */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-ink transition-colors group-hover:text-brand">
            {item.name}
          </h3>
        </div>

        {item.description && (
          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted line-clamp-2">
            {item.description}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border-soft pt-3">
          {isAvailable ? (
            <button
              type="button"
              onClick={() => onShowNotes?.(item)}
              className="inline-flex min-h-[44px] md:min-h-0 items-center gap-1.5 rounded-xl px-2 -ml-2 md:px-0 md:ml-0 text-[13px] md:text-xs font-semibold text-amber-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-brand"
            >
              <Info className="h-3.5 w-3.5" />
              <span>Recipe &amp; notes</span>
            </button>
          ) : (
            <>
              <span className="text-xs font-medium text-ink-muted">
                Temporarily unavailable
              </span>
              <span className="text-xs font-medium text-red-500">Restocking soon</span>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );
}
