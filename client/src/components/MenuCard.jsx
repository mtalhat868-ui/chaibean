import { useState } from "react";
import { motion } from "motion/react";
import { Coffee, Leaf, UtensilsCrossed, Percent, Info, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { handleImageFallback, getFallbackImage } from "../lib/imagePlaceholders";
import { resolveMediaUrl } from "../lib/mediaUrl";

// Reliable high-res product photos mapped by product name
const PRODUCT_IMAGE_FALLBACKS = {
  espresso: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80",
  cappuccino: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=800&q=80",
  "caramel latte": "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
  "iced americano": "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80",
  "doodh patti": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
  "kadak chai": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80",
  "kashmiri chai": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
  "masala chai": "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=800&q=80",
  "mint mojito": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
  "cold coffee": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
  "chicken sandwich": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
  "samosa plate": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
};

const CATEGORY_FALLBACKS = {
  coffee: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
  chai: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
  "cold drinks": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
  snacks: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
};

function getProductImage(item) {
  if (item?.image && typeof item.image === "string") {
    const s = item.image.trim();
    if (
      s.startsWith("http://") ||
      s.startsWith("https://") ||
      s.startsWith("data:image/") ||
      s.startsWith("/") ||
      s.startsWith("blob:")
    ) {
      return resolveMediaUrl(s);
    }
  }
  const key = (item?.name || "").toLowerCase().trim();
  if (PRODUCT_IMAGE_FALLBACKS[key]) {
    return PRODUCT_IMAGE_FALLBACKS[key];
  }
  const catKey = (item?.category || "").toLowerCase().trim();
  return CATEGORY_FALLBACKS[catKey] || getFallbackImage(item?.name || item?.category);
}

const FAVORITES_KEY = "chaibean-favorites";

function readFavorite(id) {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return Array.isArray(saved) && saved.includes(id);
  } catch {
    return false;
  }
}

function writeFavorite(id, nextLiked) {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    const list = Array.isArray(saved) ? saved : [];
    const updated = nextLiked
      ? Array.from(new Set([...list, id]))
      : list.filter((entry) => entry !== id);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export default function MenuCard({ item, index = 0, onOrder, onShowNotes }) {
  const itemId = String(item._id || item.name);
  const [liked, setLiked] = useState(() => readFavorite(itemId));
  const imageUrl = getProductImage(item);
  const isChai = (item.category || "").toLowerCase() === "chai";
  const isAvailable = item.isAvailable !== false;
  const hasDiscount = Number(item.discountPercentage) > 0 && Number(item.discountedPrice) > 0;
  const displayPrice = hasDiscount ? item.discountedPrice : item.price;

  const toggleFavorite = () => {
    const next = !liked;
    setLiked(next);
    writeFavorite(itemId, next);
  };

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
      <div className="relative aspect-16/10 w-full overflow-hidden bg-black/10">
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
        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-3.5 py-1 text-xs font-bold text-white shadow-md dark:from-gold dark:to-caramel dark:text-espresso">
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
            <>
              <button
                type="button"
                onClick={() => onShowNotes?.(item)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:text-brand"
              >
                <Info className="h-3.5 w-3.5" />
                <span>Recipe &amp; notes</span>
              </button>
              <button
                type="button"
                onClick={toggleFavorite}
                aria-label={liked ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`}
                aria-pressed={liked}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                  liked
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-500"
                    : "border-border-soft bg-card-elevated text-ink-muted hover:border-rose-500/40 hover:text-rose-500"
                }`}
              >
                <Heart className={`h-4 w-4 transition-transform duration-200 ${liked ? "fill-rose-500 scale-110" : ""}`} />
              </button>
            </>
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
