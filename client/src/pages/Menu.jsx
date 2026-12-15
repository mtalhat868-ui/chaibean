import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Search, Sparkles, Coffee, Leaf, X, RefreshCw, AlertCircle, Calendar } from "lucide-react";
import MenuCard from "../components/MenuCard";
import Container from "../components/ui/Container";
import Card from "../components/ui/Card";
import { apiRequest } from "../lib/apiClient";
import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";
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
    description: "Explore our single-origin coffees, slow-simmered heritage chais, cold drinks, and freshly baked snacks.",
  });
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [bookingBannerVisible, setBookingBannerVisible] = useState(false);
  const bookingBannerRef = useRef(null);

  useEffect(() => {
    const el = bookingBannerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => setBookingBannerVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const loadMenu = useCallback(async () => {
    setStatus("loading");
    setErrorMessage("");
    try {
      const { data } = await apiRequest("/api/menu");
      if (!Array.isArray(data)) {
        throw new Error("Unexpected menu response from server.");
      }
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
        if (!Array.isArray(data)) {
          throw new Error("Unexpected menu response from server.");
        }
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

  // Compute live item counts per category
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
    <div className="w-full transition-colors duration-300">
      {/* Generous top padding so the fixed floating navbar NEVER collides with or obscures the header */}
      <Container as="section" className="pt-32 pb-16 sm:pt-36 sm:pb-24">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-card-elevated px-4 py-1 text-xs font-bold uppercase tracking-[0.25em] text-brand shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
            <span>The Artisan Board</span>
          </div>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl">
            Our Handcrafted Menu
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
            Slow-simmered Assam chai in clay kulhads, calibrated 9-bar espresso extractions, refreshing iced tonics, and freshly baked hearth savories.
          </p>
        </div>

        {/* Category tabs and search */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {CATEGORIES.map((name) => {
              const isSelected = category.toLowerCase() === name.toLowerCase();
              const count = categoryCounts[name] ?? 0;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setCategory(name)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.07em] sm:tracking-wider transition-all duration-200 ${
                    isSelected
                      ? "bg-linear-to-r from-amber-700 to-amber-900 text-white shadow-md shadow-amber-950/20 dark:from-gold dark:to-caramel dark:text-espresso"
                      : "border border-border-soft bg-card text-ink-muted hover:bg-card-elevated hover:border-brand/40"
                  }`}
                >
                  <span>{name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                      isSelected
                        ? "bg-white/20 text-white dark:text-espresso"
                        : "bg-black/5 text-ink-muted dark:bg-white/10"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full max-w-xs">
            <label htmlFor="menu-search" className="sr-only">
              Search menu items
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              id="menu-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brews, chai, snacks..."
              className="min-h-[48px] sm:min-h-[44px] w-full rounded-full border border-amber-900/20 dark:border-white/15 bg-card py-2.5 pl-10 pr-11 text-base sm:text-sm font-medium text-ink outline-none transition placeholder:text-ink-muted/80 focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Loading skeleton state */}
        {status === "loading" && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Card key={idx} className="overflow-hidden p-4">
                <div className="h-52 w-full animate-pulse rounded-2xl bg-stone-200/80 dark:bg-white/10" />
                <div className="mt-4 h-5 w-2/3 animate-pulse rounded-lg bg-stone-200/80 dark:bg-white/10" />
                <div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-stone-200/60 dark:bg-white/5" />
                <div className="mt-4 h-8 w-24 animate-pulse rounded-full bg-stone-200/80 dark:bg-white/10" />
              </Card>
            ))}
          </div>
        )}

        {/* Error state with Retry button */}
        {status === "error" && (
          <div className="mt-16 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-6 sm:p-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <p className="mt-3 text-base font-semibold text-ink">
              {errorMessage || "Unable to load menu right now."}
            </p>
            <button
              type="button"
              onClick={loadMenu}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:scale-105 dark:from-gold dark:to-caramel dark:text-espresso"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty state when no items match filters */}
        {status === "ready" && visible.length === 0 && (
          <Card className="mt-16 p-6 sm:p-12 text-center">
            <p className="text-base font-semibold text-ink">
              No menu items match your search.
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Try choosing another category or clearing your search term.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setSearchQuery("");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
            >
              Reset Filters
            </button>
          </Card>
        )}

        {/* Grid */}
        {status === "ready" && visible.length > 0 && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item, index) => (
              <MenuCard
                key={item._id || item.name}
                item={item}
                index={index}
                onShowNotes={setSelectedItem}
              />
            ))}
          </div>
        )}

        {/* Booking banner */}
        <div
          ref={bookingBannerRef}
          className="mt-16 sm:mt-20 overflow-hidden rounded-2xl border border-border-soft bg-linear-to-r from-card-elevated to-cream shadow-lg dark:from-[#24120a] dark:to-[#120804]"
        >
          <div className="grid items-center md:grid-cols-5">
            <div className="relative h-56 w-full md:col-span-2 md:h-full md:min-h-[280px]">
              <img
                src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80"
                alt="Warmly lit ChaiBean cafe table set for tea and espresso tasting"
                loading="lazy"
                decoding="async"
                width={900}
                height={600}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/35 via-transparent to-transparent md:bg-linear-to-r md:from-transparent md:to-black/20" />
            </div>
            <div className="p-6 text-center md:col-span-3 md:p-10 md:text-left">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-200/60 text-brand dark:bg-card-elevated md:mx-0">
                <Coffee className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-3xl sm:text-4xl font-bold text-ink">
                Reserve Your Seat for Tasting
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-base text-ink-muted md:mx-0">
                Enjoy your chosen brews fresh from the kettle and hearth with priority seating.
              </p>
              <div className="mt-6">
                <Link
                  to="/booking"
                  className="inline-flex items-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xl transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
                >
                  <Leaf className="h-4 w-4" />
                  <span>Book Table with Order</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>

      {/* Recipe & Notes Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-900/20 bg-white p-6 shadow-2xl dark:border-gold/40 dark:bg-card"
            >
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-stone-100 hover:text-ink dark:hover:bg-white/10 dark:hover:text-cream"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-brand/25 bg-card-elevated p-1 dark:border-white/10">
                  <img
                    src={`${import.meta.env.BASE_URL}chaibean-logo.svg`}
                    alt="ChaiBean Logo"
                    width={44}
                    height={44}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-ink">
                    {selectedItem.name}
                  </h3>
                  <span className="text-xs font-semibold text-amber-800 dark:text-brand">
                    Rs {Number(selectedItem.discountedPrice > 0 ? selectedItem.discountedPrice : selectedItem.price)} · {selectedItem.category}
                  </span>
                </div>
              </div>

              <div className="mt-4 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-black/10">
                <img
                  src={getProductImage(selectedItem)}
                  alt={selectedItem.name}
                  width={480}
                  height={270}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, `${selectedItem.name} ${selectedItem.category}`)}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-4 space-y-3 text-xs leading-relaxed text-ink-muted">
                {selectedItem.description && (
                  <p>
                    <strong className="text-ink">Description:</strong> {selectedItem.description}
                  </p>
                )}
                <p>
                  <strong className="text-ink">Recipe Notes:</strong>{" "}
                  {selectedItem.notes || selectedItem.description || "Artisanal recipe prepared fresh on order."}
                </p>
              </div>

              <div className="mt-6 flex gap-2">
                <Link
                  to="/booking"
                  state={{ prefillNote: `Table order for: ${selectedItem.name} (Rs ${Number(selectedItem.discountedPrice > 0 ? selectedItem.discountedPrice : selectedItem.price)})` }}
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 rounded-full bg-linear-to-r from-amber-700 to-amber-900 py-2.5 text-center text-xs font-bold text-white shadow hover:from-amber-800 hover:to-amber-950 dark:from-gold dark:to-caramel dark:text-espresso"
                >
                  Order This Item
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-full border border-stone-300 px-5 py-2.5 text-xs font-semibold text-ink-muted hover:bg-stone-100 dark:border-white/20 dark:text-ink dark:hover:bg-white/10"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile-only slim sticky bottom CTA */}
      {!bookingBannerVisible && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-soft bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(36,20,14,0.08)] backdrop-blur-md md:hidden dark:bg-card/95">
          <Link
            to="/booking"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-amber-800 to-amber-950 px-5 py-2.5 text-sm font-bold text-white shadow-md dark:from-gold dark:to-caramel dark:text-espresso"
          >
            <Calendar className="h-4 w-4" />
            <span>Reserve a Table</span>
          </Link>
        </div>
      )}
    </div>
  );
}
