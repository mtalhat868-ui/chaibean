import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Sparkles, Coffee, Leaf, X, RefreshCw, AlertCircle } from "lucide-react";
import MenuCard from "../components/MenuCard";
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
    description: "Explore our single-origin coffees, slow-simmered heritage chais, cold drinks, and freshly baked snacks.",
  });
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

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
      <section className="mx-auto w-full max-w-7xl px-4 pt-32 pb-20 sm:px-10 sm:pt-36 sm:pb-24 lg:px-12">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-900/15 bg-amber-100/70 px-4 py-1 text-xs font-bold uppercase tracking-[0.25em] text-amber-900 shadow-xs dark:border-white/[0.08] dark:bg-[#2A201A] dark:text-[#C8956A]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>The Artisan Board</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl dark:text-[#EDE8DF]">
            Our Handcrafted Menu
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base dark:text-[#9A8878]">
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all duration-200 ${
                    isSelected
                      ? "bg-gradient-to-r from-amber-700 to-amber-900 text-white shadow-md shadow-amber-950/20 dark:from-gold dark:to-caramel dark:text-espresso"
                      : "border border-amber-900/15 bg-white/80 text-stone-700 hover:bg-amber-100/70 hover:border-amber-700 dark:border-white/[0.07] dark:bg-[#1C1510] dark:text-[#B0A498] dark:hover:bg-gold/15"
                  }`}
                >
                  <span>{name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-black/5 text-stone-500 dark:bg-white/10 dark:text-[#B0A498]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 dark:text-[#5C504A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brews, chai, snacks..."
              className="w-full rounded-full border border-amber-900/15 bg-white py-2 pl-10 pr-9 text-xs font-medium text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-700 focus:ring-2 focus:ring-amber-600/20 dark:border-white/[0.07] dark:bg-[#1C1510] dark:text-[#EDE8DF] dark:placeholder:text-cream/40 dark:focus:border-gold"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-cream"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Loading skeleton state */}
        {status === "loading" && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-3xl border border-amber-900/10 bg-white/60 p-4 dark:border-white/[0.06] dark:bg-[#1C1510]"
              >
                <div className="h-52 w-full animate-pulse rounded-2xl bg-stone-200/80 dark:bg-white/10" />
                <div className="mt-4 h-5 w-2/3 animate-pulse rounded-lg bg-stone-200/80 dark:bg-white/10" />
                <div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-stone-200/60 dark:bg-white/5" />
                <div className="mt-4 h-8 w-24 animate-pulse rounded-full bg-stone-200/80 dark:bg-white/10" />
              </div>
            ))}
          </div>
        )}

        {/* Error state with Retry button */}
        {status === "error" && (
          <div className="mt-16 rounded-3xl border border-rose-500/25 bg-rose-500/5 p-6 sm:p-10 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <p className="mt-3 text-base font-semibold text-stone-900 dark:text-[#EDE8DF]">
              {errorMessage || "Unable to load menu right now."}
            </p>
            <button
              type="button"
              onClick={loadMenu}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md transition hover:scale-105 dark:from-gold dark:to-caramel dark:text-espresso"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty state when no items match filters */}
        {status === "ready" && visible.length === 0 && (
          <div className="mt-16 rounded-3xl border border-amber-900/15 bg-white/60 p-6 sm:p-12 text-center dark:border-white/[0.06] dark:bg-[#1C1510]">
            <p className="text-base font-semibold text-stone-800 dark:text-[#EDE8DF]">
              No menu items match your search.
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-[#7A6A5A]">
              Try choosing another category or clearing your search term.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("All");
                setSearchQuery("");
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Grid */}
        {status === "ready" && visible.length > 0 && (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item, index) => (
              <MenuCard key={item._id || item.name} item={item} index={index} />
            ))}
          </div>
        )}

        {/* Booking banner */}
        <div className="mt-16 sm:mt-20 rounded-[2rem] sm:rounded-[2.5rem] border border-amber-900/15 bg-gradient-to-r from-[#edd9c0] to-[#f7eedf] p-6 text-center shadow-lg dark:border-white/[0.08] dark:bg-gradient-to-r dark:from-[#24120a] dark:to-[#120804] sm:p-12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-200/60 text-amber-900 dark:bg-[#2A201A] dark:text-[#C8956A]">
            <Coffee className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-stone-900 sm:text-3xl dark:text-[#EDE8DF]">
            Reserve Your Seat for Tasting
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-stone-600 dark:text-[#9A8878]">
            Enjoy your chosen brews fresh from the kettle and hearth with priority seating.
          </p>
          <div className="mt-6">
            <Link
              to="/booking"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-xl transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
            >
              <Leaf className="h-4 w-4" />
              <span>Book Table with Order</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
