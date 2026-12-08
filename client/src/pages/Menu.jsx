import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, X, RefreshCw, AlertCircle, ArrowRight } from "lucide-react";
import MenuCard from "../components/MenuCard";
import ItemDetailSheet from "../components/ItemDetailSheet";
import Button from "../components/ui/Button";
import SectionHeading from "../components/ui/SectionHeading";
import { apiRequest } from "../lib/apiClient";
import { usePageMeta } from "../lib/usePageMeta";

const CATEGORIES = ["All", "Coffee", "Chai", "Cold Drinks", "Snacks"];

function isMenuItem(item) {
  return (
    item &&
    typeof item === "object" &&
    typeof item.name === "string" &&
    item.name.trim().length > 0 &&
    typeof item.category === "string" &&
    Number.isFinite(Number(item.price))
  );
}

export default function Menu() {
  usePageMeta({
    title: "Menu — ChaiBean Artisan Café & Roastery",
    description:
      "Explore our single-origin coffees, slow-simmered heritage chais, cold drinks, and freshly baked snacks.",
  });

  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);

  const loadMenu = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const { data } = await apiRequest("/api/menu");
      if (!Array.isArray(data)) throw new Error("Unexpected menu response from server.");
      setItems(data.filter(isMenuItem));
      setStatus("ready");
    } catch (err) {
      setErrorMessage(err.message || "Could not load the menu. Please try again.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest("/api/menu")
      .then(({ data }) => {
        if (cancelled) return;
        if (!Array.isArray(data)) throw new Error("Unexpected menu response from server.");
        setItems(data.filter(isMenuItem));
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(err.message || "Could not load the menu. Please try again.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = { All: items.length };
    CATEGORIES.forEach((cat) => {
      if (cat !== "All") {
        counts[cat] = items.filter(
          (i) => (i.category || "").trim().toLowerCase() === cat.toLowerCase()
        ).length;
      }
    });
    return counts;
  }, [items]);

  const visible = useMemo(() => {
    return items.filter((item) => {
      const itemCat = (item.category || "").trim().toLowerCase();
      const currentCat = category.trim().toLowerCase();
      const matchesCategory = currentCat === "all" || itemCat === currentCat;
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        query === "" ||
        (item.name || "").toLowerCase().includes(query) ||
        (item.description || "").toLowerCase().includes(query) ||
        itemCat.includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [items, category, searchQuery]);

  return (
    <div className="w-full pb-24 pt-28 sm:pt-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Signature Alchemy"
            title="The Artisan"
            italicWord="Board."
            subtitle="Slow-simmered Assam chai in clay kulhads, calibrated 9-bar espresso extractions, iced tonics, and dawn-baked hearth savories."
          />

          {/* Search Input */}
          <div className="relative w-full md:max-w-xs">
            <label htmlFor="menu-search" className="sr-only">
              Search menu items
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="menu-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brews, chai, snacks..."
              className="h-12 w-full rounded-full border border-border-soft bg-surface pl-11 pr-10 text-sm font-medium text-ink outline-none transition placeholder:text-ink-muted/70 focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Horizontally Scrollable Segmented Control */}
        <div className="sticky top-20 z-30 -mx-5 mt-8 bg-canvas/85 px-5 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-full sm:border sm:border-border-soft sm:bg-surface/80 sm:px-2 sm:py-2">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {CATEGORIES.map((name) => {
              const isSelected = category.toLowerCase() === name.toLowerCase();
              const count = categoryCounts[name] ?? 0;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setCategory(name)}
                  className={`relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    isSelected
                      ? "text-white dark:text-espresso-deep"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="menuPageTab"
                      className="absolute inset-0 rounded-full bg-brand shadow-[var(--shadow-xs)]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{name}</span>
                  <span
                    className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected ? "bg-white/20" : "bg-surface-2 text-ink-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading Skeleton */}
        {status === "loading" && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[24px] border border-border-soft bg-surface p-4"
              >
                <div className="aspect-[4/5] w-full animate-pulse rounded-[18px] bg-surface-2" />
                <div className="mt-4 h-5 w-2/3 animate-pulse rounded-lg bg-surface-2" />
                <div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-surface-2" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {status === "error" && (
          <div className="mt-14 rounded-[28px] border border-danger/25 bg-danger/5 p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-danger" />
            <p className="mt-3 text-base font-semibold text-ink">
              {errorMessage || "Unable to load menu right now."}
            </p>
            <Button
              onClick={loadMenu}
              className="mt-5"
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Empty State */}
        {status === "ready" && visible.length === 0 && (
          <div className="mt-14 rounded-[28px] border border-border-soft bg-surface p-10 text-center shadow-[var(--shadow-sm)]">
            <p className="font-display text-2xl font-semibold text-ink">
              No brews match your search.
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Try another category or clear your search term.
            </p>
            <Button
              onClick={() => {
                setCategory("All");
                setSearchQuery("");
              }}
              variant="outline"
              className="mt-5"
            >
              Reset Filters
            </Button>
          </div>
        )}

        {/* Menu Grid */}
        {status === "ready" && visible.length > 0 && (
          <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visible.map((item, idx) => (
                <MenuCard
                  key={item._id || item.name}
                  item={item}
                  index={idx}
                  featured={category === "All" && !searchQuery && idx === 0}
                  onShowNotes={setSelectedItem}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Tasting Reservation Banner */}
        <div className="mt-20 grid overflow-hidden rounded-[28px] border border-border-soft bg-surface shadow-[var(--shadow-md)] md:grid-cols-12">
          <div className="relative min-h-[240px] md:col-span-5">
            <img
              src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=85"
              alt="Warmly lit ChaiBean cafe table"
              loading="lazy"
              decoding="async"
              className="cb-photo h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-12 md:col-span-7">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
              Table Concierge
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Reserve your seat for <em className="font-normal italic text-brand">tasting.</em>
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
              Enjoy your chosen brews fresh from the kettle and hearth with priority seating at Lane 42.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/booking" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Book a Table
              </Button>
              <Button to="/booking?tab=takeaway" variant="ghost">
                Order Takeaway
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ItemDetailSheet item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
