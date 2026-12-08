import { useState } from "react";
import { Link } from "react-router-dom";
import { Flame, Droplets, Milk, Calendar, Check } from "lucide-react";
import SheetModal from "./ui/SheetModal";
import Stepper from "./ui/Stepper";
import Button from "./ui/Button";
import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";
import { addToCart, readCart } from "../lib/cartStorage";

function DotMeter({ label, level = 3, max = 5, icon: Icon }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
        <Icon className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
        {label}
      </span>
      <div className="flex items-center gap-1" aria-label={`${label}: ${level} of ${max}`}>
        {Array.from({ length: max }).map((_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full transition-colors ${
              i < level ? "bg-brand" : "bg-border-soft"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function getProfile(item) {
  const cat = (item?.category || "").toLowerCase();
  const name = (item?.name || "").toLowerCase();
  if (cat === "chai") {
    return {
      strength: name.includes("kadak") || name.includes("doodh") ? 5 : 4,
      sweetness: name.includes("kashmiri") ? 3 : 4,
      milk: "Whole / Buffalo Milk",
    };
  }
  if (cat === "cold drinks") {
    return { strength: 3, sweetness: 3, milk: name.includes("mojito") ? "None (Sparkling)" : "Chilled Whole Milk" };
  }
  if (cat === "snacks") {
    return { strength: 2, sweetness: 1, milk: "Served Warm" };
  }
  return {
    strength: name.includes("espresso") ? 5 : 4,
    sweetness: name.includes("caramel") ? 4 : 2,
    milk: name.includes("espresso") ? "Black / Single Origin" : "Micro-steamed Whole",
  };
}

function ItemDetailContent({ item, onClose }) {
  const itemId = String(item._id || item.name);
  const [qty, setQty] = useState(() => {
    const existing = Number(readCart()[itemId]) || 0;
    return existing > 0 ? existing : 1;
  });
  const [added, setAdded] = useState(false);

  const hasDiscount = Number(item.discountPercentage) > 0 && Number(item.discountedPrice) > 0;
  const price = Number(hasDiscount ? item.discountedPrice : item.price);
  const profile = getProfile(item);

  const handleAddToOrder = () => {
    const current = Number(readCart()[itemId]) || 0;
    const delta = qty - current;
    if (delta !== 0) {
      addToCart(itemId, delta);
    } else if (current === 0) {
      addToCart(itemId, qty);
    }
    setAdded(true);
    setTimeout(() => {
      onClose?.();
    }, 550);
  };

  return (
    <>
      {/* Warm-graded Hero Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-surface-2">
        <img
          src={getProductImage(item)}
          alt={item.name}
          width={640}
          height={400}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => handleImageFallback(e, `${item.name} ${item.category}`)}
          className="cb-photo h-full w-full object-cover"
        />
        <span className="absolute left-3.5 top-3.5 rounded-full bg-[#0E0907]/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
          {item.category}
        </span>
      </div>

      {/* Title & Price */}
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
          {item.name}
        </h3>
        <span className="shrink-0 font-display text-2xl font-semibold text-brand">
          Rs {price}
        </span>
      </div>

      {item.description && (
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          {item.description}
        </p>
      )}

      {/* Tasting Dot Meters */}
      <div className="mt-5 divide-y divide-border-soft rounded-[16px] border border-border-soft bg-surface-2/50 px-4 py-1">
        <DotMeter label="Body & Strength" level={profile.strength} icon={Flame} />
        <DotMeter label="Natural Sweetness" level={profile.sweetness} icon={Droplets} />
        <div className="flex items-center justify-between py-2">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
            <Milk className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} />
            Preparation
          </span>
          <span className="text-xs font-semibold text-ink">{profile.milk}</span>
        </div>
      </div>

      {/* Recipe Notes */}
      <div className="mt-4 rounded-[16px] border border-border-soft bg-surface p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
          Barista &amp; Kettle Notes
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          {item.notes || item.description || "Prepared fresh to order in small batches."}
        </p>
      </div>

      {/* Quantity Stepper + Full-Width Add CTA */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Stepper
          value={qty}
          min={1}
          max={20}
          label={item.name}
          onDecrement={() => setQty((q) => Math.max(1, q - 1))}
          onIncrement={() => setQty((q) => Math.min(20, q + 1))}
          className="justify-center"
        />
        <Button
          onClick={handleAddToOrder}
          size="lg"
          className="flex-1"
          leftIcon={added ? <Check className="h-4 w-4" /> : undefined}
        >
          {added ? "Added to Order" : `Add to order · Rs ${price * qty}`}
        </Button>
      </div>

      {/* Secondary: Reserve Table with Item */}
      <div className="mt-3 text-center">
        <Link
          to="/booking"
          state={{ prefillNote: `Table order for: ${item.name} (Rs ${price})` }}
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition hover:text-brand"
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Or reserve a table with this item</span>
        </Link>
      </div>
    </>
  );
}

export default function ItemDetailSheet({ item, onClose }) {
  return (
    <SheetModal open={Boolean(item)} onClose={onClose} title={item?.name || "Details"} maxWidth="max-w-lg">
      {item && <ItemDetailContent key={item._id || item.name} item={item} onClose={onClose} />}
    </SheetModal>
  );
}
