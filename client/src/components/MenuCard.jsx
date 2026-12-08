import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Plus, Info, Coffee, Leaf, Sparkles } from "lucide-react";
import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";
import { addToCart, readCart } from "../lib/cartStorage";
import Stepper from "./ui/Stepper";
import Rating from "./ui/Rating";

/**
 * Derive editorial tags and placeholder rating for a menu item
 * when not explicitly provided by the backend schema.
 */
function getItemMeta(item) {
  const name = (item.name || "").toLowerCase();
  const cat = (item.category || "").toLowerCase();
  const tags = [];

  if (name.includes("doodh") || name.includes("caramel") || name.includes("espresso")) {
    tags.push("Bestseller");
  }
  if (cat === "chai" || name.includes("masala") || name.includes("kadak")) {
    tags.push("Spiced");
  }
  if (cat === "cold drinks") {
    tags.push("Iced");
  }
  if (cat === "snacks") {
    tags.push("Fresh Hearth");
  }
  if (tags.length === 0) {
    tags.push(item.category || "Signature");
  }

  // Sample editorial rating (replace with live review average when available)
  const sampleRating = name.includes("doodh") || name.includes("latte") ? 5 : 4.8;
  return { tags: tags.slice(0, 2), sampleRating };
}

export default function MenuCard({
  item,
  index = 0,
  featured = false,
  onShowNotes,
}) {
  const imageUrl = getProductImage(item);
  const isChai = (item.category || "").toLowerCase() === "chai";
  const isAvailable = item.isAvailable !== false;
  const hasDiscount = Number(item.discountPercentage) > 0 && Number(item.discountedPrice) > 0;
  const displayPrice = Number(hasDiscount ? item.discountedPrice : item.price);
  const itemId = String(item._id || item.name);

  const [qty, setQty] = useState(() => Number(readCart()[itemId]) || 0);

  useEffect(() => {
    const sync = () => setQty(Number(readCart()[itemId]) || 0);
    window.addEventListener("chaibean-cart-updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("chaibean-cart-updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, [itemId]);

  const { tags, sampleRating } = getItemMeta(item);

  const handleDelta = (delta) => {
    const next = addToCart(itemId, delta);
    setQty(Number(next[itemId]) || 0);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.24), ease: [0.22, 1, 0.36, 1] }}
      data-cursor={isAvailable ? "View" : undefined}
      onClick={() => isAvailable && onShowNotes?.(item)}
      className={`group relative flex overflow-hidden rounded-[24px] border transition-all duration-300 ${
        featured ? "sm:col-span-2 sm:grid sm:grid-cols-12" : "flex-col"
      } ${
        isAvailable
          ? "cursor-pointer border-border-soft bg-surface shadow-[var(--shadow-sm)] hover:-translate-y-1 hover:border-border-mid hover:shadow-[var(--shadow-md)]"
          : "border-border-soft bg-surface-2/60 opacity-70"
      }`}
    >
      {/* 4:5 Editorial Portrait Image */}
      <div
        className={`relative overflow-hidden bg-surface-2 ${
          featured ? "aspect-[4/5] sm:col-span-6 sm:aspect-auto sm:min-h-[340px]" : "aspect-[4/5] w-full"
        }`}
      >
        <img
          src={imageUrl}
          alt={item.name}
          width={640}
          height={800}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => handleImageFallback(e, `${item?.name || ""} ${item?.category || ""}`)}
          className={`cb-photo h-full w-full object-cover transition-transform duration-700 ease-out ${
            isAvailable ? "group-hover:scale-[1.06]" : "grayscale"
          }`}
        />

        {/* Subtle bottom vignette */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-[#0E0907]/60 to-transparent" />

        {/* Category + Discount */}
        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#0E0907]/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
            {isChai ? (
              <Leaf className="h-3 w-3 text-saffron" strokeWidth={1.75} />
            ) : (
              <Coffee className="h-3 w-3 text-saffron" strokeWidth={1.75} />
            )}
            <span>{item.category}</span>
          </span>
          {hasDiscount && isAvailable && (
            <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
              {item.discountPercentage}% OFF
            </span>
          )}
        </div>

        {/* Hover "Recipe & notes" slide-up cue */}
        {isAvailable && (
          <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex translate-y-2 items-center justify-between opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-semibold text-ink backdrop-blur-md">
              <Info className="h-3 w-3 text-brand" />
              Recipe &amp; notes
            </span>
          </div>
        )}

        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0E0907]/60 backdrop-blur-[2px]">
            <span className="rounded-full bg-danger px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white">
              Sold Out Today
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div
        className={`flex flex-1 flex-col justify-between p-5 ${
          featured ? "sm:col-span-6 sm:p-7" : ""
        }`}
      >
        <div>
          {featured && (
            <span className="mb-2 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              <Sparkles className="h-3 w-3" /> House Featured Pour
            </span>
          )}

          {/* Title & Clean Serif Price */}
          <div className="flex items-start justify-between gap-3">
            <h3
              className={`font-display font-semibold leading-tight text-ink transition-colors group-hover:text-brand ${
                featured ? "text-2xl sm:text-3xl" : "text-xl"
              }`}
            >
              {item.name}
            </h3>
            <div className="shrink-0 text-right">
              <span className="font-display text-lg font-semibold text-ink">
                Rs {displayPrice}
              </span>
              {hasDiscount && (
                <span className="block text-xs text-ink-muted line-through">
                  Rs {Number(item.price)}
                </span>
              )}
            </div>
          </div>

          {/* Tasting Note Line */}
          {(item.notes || item.description) && (
            <p
              className={`mt-2 text-sm leading-relaxed text-ink-muted ${
                featured ? "line-clamp-3" : "line-clamp-2"
              }`}
            >
              {item.description || item.notes}
            </p>
          )}

          {/* Tags & Rating */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border-soft bg-surface-2/80 px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
            <Rating value={sampleRating} size="sm" />
          </div>
        </div>

        {/* Bottom Action Row: Recipe button + Round '+' Add / Stepper */}
        <div
          className="mt-5 flex items-center justify-between gap-3 border-t border-border-soft pt-4"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onShowNotes?.(item)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-brand focus-visible:outline-none focus-visible:underline"
          >
            <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Recipe &amp; notes</span>
          </button>

          {isAvailable ? (
            qty > 0 ? (
              <Stepper
                size="sm"
                value={qty}
                label={item.name}
                onDecrement={() => handleDelta(-1)}
                onIncrement={() => handleDelta(1)}
              />
            ) : (
              <button
                type="button"
                data-cursor="Add"
                onClick={() => handleDelta(1)}
                aria-label={`Add ${item.name} to order`}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-[var(--shadow-xs)] transition-all duration-200 hover:scale-105 hover:bg-brand-deep active:scale-95 dark:text-espresso-deep"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
              </button>
            )
          ) : (
            <span className="text-xs font-medium text-ink-muted">Restocking</span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
