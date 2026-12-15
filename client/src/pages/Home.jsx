// =================================================================================================
// [COMMIT] fix(home): Responsive hero showcase, non-overlapping product selector & bean layer fixes
// RATIONALE:
//   1. The four product thumbnails now live in a 4-column grid that always fits inside the right
//      column, so the large showcase image can never hide them (no more overflow behind it).
//   2. The selected thumbnail is highlighted with a border, glow and a small lift instead of a
//      scale transform, so it never overlaps its neighbors. All four stay equal-sized squares.
//   3. Smooth transitions for thumbnail state changes and for the swapped hero content.
//   4. Hero is fully responsive: stacked on mobile/tablet, three-column on large desktops (xl+).
//   5. Floating beans: rotation moved to an inner wrapper (an inline transform on the outer element
//      overrode the Tailwind scale utilities) and invalid scale-* classes replaced with valid ones.
//   6. Invalid `scale-108` utilities in the menu and moodboard sections replaced with `scale-[1.08]`.
// =================================================================================================

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../lib/mediaUrl";
import { CAFE_CONFIG } from "../lib/cafeConfig";
import { usePageMeta } from "../lib/usePageMeta";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

import {
  Coffee,
  Clock,
  MapPin,
  Star,
  Info,
  X,
  Sparkles,
  UtensilsCrossed,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Flame,
  Gauge,
  Quote,
  Calendar,
} from "lucide-react";

import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";

// -------------------------------------------------------------------------------------------------
// [DATA] Glacé Reference 4-Drink Collection (Matched to MongoDB Seed Model)
// -------------------------------------------------------------------------------------------------
const GLACE_DRINKS = [
  {
    id: "iced-latte",
    dbName: "Caramel Latte",
    category: "Coffee",
    title: "Iced Latte & Double Espresso",
    watermark: "Iced Latte · Espresso",
    desc: "Two shots of house espresso poured over fresh cold milk and clear ice, silky, balanced and gently sweet.",
    descLine1: "Two shots of house espresso poured over fresh cold",
    descLine2: "milk and clear ice, silky, balanced",
    descLine3: "and gently sweet.",
    subTitle: "Slow Brewed, Served Cold",
    subDesc: "Small-batch ingredients over crystal-clear ice. Refreshing, smooth and handcrafted to order.",
    defaultPrice: 550,
    accentGlow: "rgba(229, 179, 88, 0.22)",
    image: `${import.meta.env.BASE_URL}iced-latte-hero.jpg`,
    thumb: `${import.meta.env.BASE_URL}iced-latte-hero.jpg`,
  },
  {
    id: "dark-mocha",
    dbName: "Cold Coffee",
    category: "Cold Drinks",
    title: "Dark Mocha & Iced Cocoa",
    watermark: "Dark Mocha · Cacao",
    desc: "Rich single-origin espresso blended with melted Belgian dark chocolate, cold whole milk and crushed ice.",
    descLine1: "Rich single-origin espresso blended with melted",
    descLine2: "Belgian dark chocolate, cold milk",
    descLine3: "and crushed ice.",
    subTitle: "Double Pulled, Velvety Rich",
    subDesc: "Bittersweet dark cacao layered with micro-textured cream and freshly roasted coffee dust.",
    defaultPrice: 480,
    accentGlow: "rgba(160, 85, 45, 0.25)",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&h=900&crop=center&q=85",
    thumb: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=300&h=300&crop=center&q=80",
  },
  {
    id: "kashmiri-chai",
    dbName: "Kashmiri Chai",
    category: "Chai",
    title: "Gulabi Noon Chai & Almonds",
    watermark: "Kashmiri · Noon Chai",
    desc: "Authentic slow-aerated Himalayan pink tea churned with sweet cream, sea salt, and roasted almond slivers.",
    descLine1: "Slow-aerated Himalayan pink tea churned with",
    descLine2: "sweet cream, sea salt and",
    descLine3: "roasted almonds.",
    subTitle: "Mountain Heritage, Handcrafted",
    subDesc: "Slowly brewed from high-altitude tea gardens, served velvety smooth with crushed pistachios.",
    defaultPrice: 350,
    accentGlow: "rgba(217, 130, 130, 0.22)",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&h=900&crop=center&q=85",
    thumb: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=300&h=300&crop=center&q=80",
  },
  {
    id: "doodh-patti",
    dbName: "Doodh Patti",
    category: "Chai",
    title: "Royal Kadak Doodh Patti",
    watermark: "Kadak Chai · Assam",
    desc: "Whole Assam CTC tea leaves boiled in fresh buffalo milk with cracked green cardamom and wild saffron threads.",
    descLine1: "Whole Assam CTC tea boiled in fresh buffalo",
    descLine2: "milk with green cardamom",
    descLine3: "and saffron.",
    subTitle: "Simmered Slow, Full Flavored",
    subDesc: "Poured from height for rich natural froth. The quintessential warmth of home.",
    defaultPrice: 200,
    accentGlow: "rgba(212, 162, 74, 0.25)",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=900&h=900&crop=center&q=85",
    thumb: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=300&h=300&crop=center&q=80",
  },
];

// Fallback items matching backend MongoDB seed schema when offline
const FALLBACK_SPECIALTIES = [
  {
    _id: "fb-1",
    name: "Espresso",
    category: "Coffee",
    price: 350,
    description: "Rich and bold single-origin double shot extracted at 9 bars.",
    image: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80",
    notes: "Colombian Huila beans extracted with rich hazelnut crema.",
  },
  {
    _id: "fb-2",
    name: "Caramel Latte",
    category: "Coffee",
    price: 550,
    description: "Smooth double-ristretto with silky steamed milk foam and house caramel drizzle.",
    image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
    notes: "Single-origin Colombian beans extracted at 9 bars of pressure.",
  },
  {
    _id: "fb-3",
    name: "Doodh Patti",
    category: "Chai",
    price: 200,
    description: "Classic creamy milk tea slow-simmered in buffalo milk with cardamom and ginger.",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    notes: "Served in an earthen clay kulhad for natural kiln warmth.",
  },
  {
    _id: "fb-4",
    name: "Kashmiri Chai",
    category: "Chai",
    price: 350,
    description: "Traditional pink tea churned with whole milk, sea salt, and crushed pistachios.",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
    notes: "Aerated and slow-brewed from mountain green tea leaves.",
  },
  {
    _id: "fb-5",
    name: "Cold Coffee",
    category: "Cold Drinks",
    price: 480,
    description: "Slow-drip espresso blended with vanilla bean ice cream and dark cocoa.",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
    notes: "16-hour cold steep with velvety micro-texture.",
  },
  {
    _id: "fb-6",
    name: "Mint Mojito",
    category: "Cold Drinks",
    price: 380,
    description: "Fresh crushed garden mint, zesty key lime, pure cane sugar, and chilled soda.",
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80",
    notes: "Crisp and effervescent refresher prepared to order.",
  },
  {
    _id: "fb-7",
    name: "Chicken Sandwich",
    category: "Snacks",
    price: 500,
    description: "Herb-grilled chicken breast with garlic aioli on fresh-baked sourdough.",
    image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80",
    notes: "Made daily at our in-house micro bakery.",
  },
  {
    _id: "fb-8",
    name: "Samosa Plate",
    category: "Snacks",
    price: 250,
    description: "Crispy golden pastries stuffed with spiced potatoes, served with tamarind chutney.",
    image: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
    notes: "Crisp flaky crust fried fresh to order.",
  },
];

// Pinterest Bento Moodboard Tiles
const MOODBOARD_TILES = [
  {
    title: "The Bookshelf & Velvet Armchairs",
    caption: "Sunlit morning corner reserved for slow sips, notebooks, and good books.",
    image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80",
    span: "md:col-span-2 md:row-span-2",
    badge: "Cozy Corner",
  },
  {
    title: "9-Bar Espresso Extraction",
    caption: "Single origin Colombian beans pulled with thick golden hazelnut crema.",
    image: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80",
    span: "md:col-span-1 md:row-span-1",
    badge: "Espresso Lab",
  },
  {
    title: "Simmering Brass Kettle",
    caption: "Assam leaves slow-boiled with hand-crushed green cardamom.",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
    span: "md:col-span-1 md:row-span-1",
    badge: "Kadak Chai",
  },
  {
    title: "Evening Amber & Vinyl Music",
    caption: "Warm incandescent lighting, low-volume jazz, and calm conversations.",
    image: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80",
    span: "md:col-span-3 md:row-span-1",
    badge: "Evening Vibe",
  },
];

// Coffeehouse Devotee Journal Testimonials
const SPOTLIGHT_PATRON = {
  quote:
    "The Doodh Patti in an authentic earthen kulhad is poetry. You taste the kiln-fired warmth and hand-cracked cardamom in every single sip. Finding a sanctuary that respects traditional tea simmering as deeply as 9-bar espresso is rare.",
  name: "Zainab Malik",
  role: "Interior Architect & Daily Regular",
  badge: "Regular since 2023",
  favorite: "Royal Kadak Doodh Patti",
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
  rating: 5,
};

const COMPANION_PATRONS = [
  {
    quote:
      "Their single-origin Colombian beans pulled at 9 bars yield a hazelnut crema you normally only find in Milan. The quiet study booths make it my go-to writing desk.",
    name: "Farhan Siddiqui",
    role: "Author & Coffee Connoisseur",
    badge: "Coffee Devotee",
    favorite: "Caramel Latte & Double Ristretto",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    rating: 5,
  },
  {
    quote:
      "The Gulabi Noon Chai with roasted almond slivers is unmatched anywhere in the city. The ambient vinyl music and warm lighting feel like home.",
    name: "Ayesha Qureshi",
    role: "Brand Strategist & Weekend Guest",
    badge: "Tea Aficionado",
    favorite: "Kashmiri Noon Chai",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
    rating: 5,
  },
];

// Decorative floating coffee bean. Rotation lives on the inner element so that it never
// overrides the Tailwind scale / animation transforms applied to the outer wrapper.
function FloatingBean({ className = "", blur = "blur-none", rotation = 0 }) {
  return (
    <div className={`pointer-events-none select-none ${blur} ${className}`}>
      <div style={{ transform: `rotate(${rotation}deg)` }}>
        <svg width="42" height="28" viewBox="0 0 42 28" fill="none" className="drop-shadow-lg">
          <ellipse cx="21" cy="14" rx="20" ry="13" fill="#381d11" stroke="#5a2f1c" strokeWidth="1.5" />
          <path
            d="M6 14 C14 11 18 17 21 14 C24 11 28 17 36 14"
            stroke="#1a0b06"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <ellipse cx="21" cy="14" rx="16" ry="9" fill="#29140b" opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}

export default function Home() {
  usePageMeta({
    title: "ChaiBean — Artisan Café & Roastery Sanctuary",
    description: "Experience authentic slow-simmered chais, single-origin espresso rituals, and intimate table reservations at ChaiBean.",
  });
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [activeDrinkIndex, setActiveDrinkIndex] = useState(0);
  const [menuItems, setMenuItems] = useState(FALLBACK_SPECIALTIES);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedItem, setSelectedItem] = useState(null);
  const [activePillar, setActivePillar] = useState(null);
  const [reservationVisible, setReservationVisible] = useState(false);
  const reservationRef = useRef(null);
  const heroTouchStartX = useRef(null);

  useEffect(() => {
    const el = reservationRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => setReservationVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleHeroTouchStart = (e) => {
    heroTouchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleHeroTouchEnd = (e) => {
    if (heroTouchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX !== "number") return;
    const diff = endX - heroTouchStartX.current;
    heroTouchStartX.current = null;
    if (Math.abs(diff) < 40) return;
    setActiveDrinkIndex((prev) =>
      diff < 0 ? (prev + 1) % GLACE_DRINKS.length : (prev - 1 + GLACE_DRINKS.length) % GLACE_DRINKS.length
    );
  };

  const activeDrink = GLACE_DRINKS[activeDrinkIndex];

  const reveal = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.15 },
          transition: { duration: 0.45, delay },
        };

  // Fetch real menu items from MongoDB backend
  useEffect(() => {
    let active = true;
    async function loadMenu() {
      try {
        const res = await apiFetch("/api/menu");
        if (!res.ok) throw new Error("Backend menu offline");
        const data = await res.json();
        if (active && Array.isArray(data) && data.length > 0) {
          const enriched = data.map((item) => ({
            ...item,
            image: getProductImage(item),
            notes: item.notes || item.description || "Artisanal recipe prepared fresh on order.",
          }));
          setMenuItems(enriched);
        }
      } catch {
        // Fallback remains active seamlessly
      }
    }
    loadMenu();
    return () => {
      active = false;
    };
  }, []);

  const getDrinkPrice = (drink) => {
    const found = menuItems.find(
      (m) => m.name.toLowerCase() === (drink.dbName || drink.name || "").toLowerCase()
    );
    return found ? Number(found.price) : (drink.defaultPrice || drink.price || 350);
  };

  const handleOrderDrink = (drink) => {
    const price = getDrinkPrice(drink);
    const title = drink.title || drink.name;
    navigate("/booking", {
      state: { prefillNote: `Table order for: ${title} (Rs ${price})` },
    });
  };

  const filteredItems =
    activeCategory === "All"
      ? menuItems
      : menuItems.filter((i) => i.category.toLowerCase() === activeCategory.toLowerCase());

  return (
    <div className="relative w-full overflow-hidden transition-colors duration-300">
      {/* ========================================================================================= */}
      {/* SECTION 1: HERO PRODUCT SHOWCASE (stacked on mobile/tablet, three columns on xl+)         */}
      {/* ========================================================================================= */}
      <section className="relative flex min-h-[92dvh] md:min-h-[92vh] w-full items-center overflow-hidden px-4 pt-28 pb-14 sm:px-10 sm:pt-36 xl:px-16">
        {/* Ambient Subtle Radial Glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${activeDrink.accentGlow}, transparent 65%)`,
          }}
        />

        {/* Giant Watermark Typography (strictly background) */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 select-none overflow-hidden text-center">
          <AnimatePresence mode="wait">
            <motion.h2
              key={activeDrink.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -30 }}
              transition={{ duration: 0.6 }}
              className="font-display text-[14vw] font-bold uppercase tracking-wider whitespace-nowrap text-amber-950/[0.04] sm:text-[11vw] dark:text-white/[0.05]"
            >
              {activeDrink.watermark}
            </motion.h2>
          </AnimatePresence>
        </div>

        {/* Floating beans: strictly background (z-0), peripheral coordinates only */}
        <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden opacity-35 md:opacity-100">
          {/* Top-Left Outer Gutter */}
          <FloatingBean
            className="animate-float-gentle absolute left-3 top-8 scale-100 opacity-70"
            blur="blur-[1px]"
            rotation={-25}
          />
          <FloatingBean
            className="animate-float-slow absolute left-8 top-32 scale-90 opacity-60"
            blur="blur-[2px]"
            rotation={15}
          />
          {/* Bottom-Left Far Edge */}
          <FloatingBean
            className="animate-float-reverse absolute -left-4 bottom-12 scale-[1.2] opacity-65"
            blur="blur-[2.5px]"
            rotation={40}
          />
          <FloatingBean
            className="animate-float-gentle absolute left-14 bottom-4 scale-[0.8] opacity-50"
            blur="blur-[1.5px]"
            rotation={-10}
          />
          {/* Top-Right Safe Zone */}
          <FloatingBean
            className="animate-float-slow absolute right-6 top-8 scale-110 opacity-75"
            blur="blur-[1px]"
            rotation={-35}
          />
          <FloatingBean
            className="animate-float-reverse absolute right-14 top-28 scale-[0.85] opacity-55"
            blur="blur-[2px]"
            rotation={25}
          />
          {/* Bottom-Right Far Edge */}
          <FloatingBean
            className="animate-float-gentle absolute right-4 bottom-12 scale-125 opacity-70"
            blur="blur-[2px]"
            rotation={20}
          />
          <FloatingBean
            className="animate-float-slow absolute right-16 bottom-4 scale-90 opacity-50"
            blur="blur-[1.5px]"
            rotation={-15}
          />
          {/* Distant Background Beans Far Behind Center Stage */}
          <FloatingBean
            className="animate-float-reverse absolute left-[45%] top-10 scale-[0.8] opacity-25"
            blur="blur-[3px]"
            rotation={60}
          />
          <FloatingBean
            className="animate-float-slow absolute left-[55%] bottom-10 scale-75 opacity-20"
            blur="blur-[3px]"
            rotation={-45}
          />
        </div>

        {/* Hero stage: strictly foreground (z-20) */}
        <div className="relative z-20 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 sm:gap-8 xl:grid-cols-12 xl:gap-12">
          {/* Left Column: Title, Description, Price & Order Button (3rd on mobile, 1st on desktop) */}
          <div className="order-3 xl:order-1 min-w-0 text-center xl:col-span-4 xl:text-left">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDrink.id}
                initial={prefersReducedMotion ? false : { opacity: 0, x: -25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: 25 }}
                transition={{ duration: 0.4 }}
              >
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-900/15 bg-amber-100/60 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.22em] text-amber-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-brand">
                  <Sparkles className="h-3 w-3" />
                  <span>Artisan Roastery · Slow Chai</span>
                </div>
                <h1 className="font-display text-3xl font-semibold leading-[1.15] text-ink sm:text-5xl 2xl:text-6xl dark:text-ink">
                  {activeDrink.title}
                </h1>

                <p className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-ink-muted sm:text-[13.5px] xl:mx-0 xl:text-left dark:text-ink-muted">
                  <span className="block">{activeDrink.descLine1}</span>
                  <span className="mt-0.5 block">{activeDrink.descLine2}</span>
                  <span className="mt-0.5 block">{activeDrink.descLine3}</span>
                </p>

                {/* Price tag synchronized with MongoDB */}
                <div className="mt-4 flex items-center justify-center gap-2.5 xl:justify-start">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-muted dark:text-ink-muted">
                    Live Price:
                  </span>
                  <span className="font-display text-2xl font-bold text-amber-700 dark:text-brand">
                    Rs {getDrinkPrice(activeDrink)}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 xl:justify-start">
                  <button
                    type="button"
                    onClick={() => handleOrderDrink(activeDrink)}
                    className="group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-r from-amber-800 to-amber-950 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-950/25 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98] dark:from-[#C8956A] dark:to-[#A77545] dark:text-espresso-deep dark:shadow-black/40"
                  >
                    <span>Order Now</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>

                  <a
                    href="#menu-section"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-amber-900/20 bg-white/80 md:bg-white/60 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.07em] sm:tracking-wider text-amber-900 backdrop-blur-xs transition-all hover:border-amber-800/40 hover:bg-white dark:border-white/15 dark:bg-white/[0.04] dark:text-brand dark:hover:bg-white/[0.08]"
                  >
                    Explore Menu ↓
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Center Column: Square product showcase with hover overlay (1st on mobile, 2nd on desktop) */}
          <div
            className="order-1 xl:order-2 relative flex min-w-0 items-center justify-center xl:col-span-4"
            onTouchStart={handleHeroTouchStart}
            onTouchEnd={handleHeroTouchEnd}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDrink.id}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.95, y: -15 }}
                transition={{ type: "spring", stiffness: 280, damping: 26 }}
                className="group relative z-20 aspect-[4/5] sm:aspect-square w-full max-w-[300px] cursor-pointer overflow-hidden rounded-[2.25rem] sm:rounded-[2.5rem] border border-amber-900/15 shadow-2xl transition-colors duration-300 hover:border-amber-700 sm:max-w-[380px] md:max-w-[420px] xl:max-w-full dark:border-white/[0.08] dark:hover:border-gold"
                onClick={() => handleOrderDrink(activeDrink)}
                title="Click to order this handcrafted drink"
              >
                {/* Ambient soft glow behind cup */}
                <div
                  style={{ background: activeDrink.accentGlow }}
                  className="pointer-events-none absolute inset-0 z-[1] m-auto h-60 w-60 rounded-full opacity-75 blur-3xl"
                />

                {/* Product image: fills the square edge-to-edge */}
                <img
                  src={activeDrink.image}
                  alt={activeDrink.title}
                  width={420}
                  height={420}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, `${activeDrink.title} ${activeDrink.category}`)}
                  className="absolute inset-0 z-[2] h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                />

                {/* Hover overlay */}
                <div className="absolute inset-0 z-[3] flex flex-col items-center justify-center gap-2.5 bg-gradient-to-t from-black/85 via-black/50 to-black/25 p-6 text-center opacity-0 backdrop-blur-[3px] transition-opacity duration-300 group-hover:opacity-100">
                  <span className="text-xs font-bold uppercase tracking-[0.25em] text-gold">
                    {activeDrink.category}
                  </span>
                  <h4 className="font-display text-xl font-bold text-white">
                    {activeDrink.title}
                  </h4>
                  <span className="font-display text-lg font-bold text-gold">
                    Rs {getDrinkPrice(activeDrink)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOrderDrink(activeDrink);
                    }}
                    className="mt-1 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-700 via-amber-600 to-amber-800 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-xl shadow-amber-950/40 transition-transform duration-200 hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
                  >
                    <UtensilsCrossed className="h-4 w-4" />
                    <span>Order This Brew</span>
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Column: Subtitle, secondary description & 4-card selector (2nd on mobile with selector first, 3rd on desktop) */}
          <div className="order-2 xl:order-3 flex min-w-0 flex-col-reverse items-center text-center xl:col-span-4 xl:flex-col xl:items-end xl:text-right">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDrink.id}
                initial={prefersReducedMotion ? false : { opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -25 }}
                transition={{ duration: 0.4 }}
                className="mt-5 max-w-md xl:mt-0"
              >
                <h3 className="font-display text-2xl italic text-ink sm:text-3xl dark:text-ink">
                  {activeDrink.subTitle}
                </h3>

                <p className="mt-3 text-xs leading-relaxed text-ink-muted sm:text-sm dark:text-ink-muted">
                  {activeDrink.subDesc}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* ------------------------------------------------------------------------------- */}
            {/* 4-product selector: equal square cells in a grid that always fits its column.   */}
            {/* The selected card is highlighted (border, glow, lift) and never scaled, so it   */}
            {/* cannot cover its neighbors or the showcase image.                              */}
            {/* ------------------------------------------------------------------------------- */}
            <div
              role="group"
              aria-label="Choose a drink"
              className="mt-0 xl:mt-8 grid w-full max-w-[280px] sm:max-w-md grid-cols-4 gap-2.5 sm:gap-4"
            >
              {GLACE_DRINKS.map((drink, idx) => {
                const isSelected = idx === activeDrinkIndex;
                return (
                  <button
                    key={drink.id}
                    type="button"
                    onClick={() => setActiveDrinkIndex(idx)}
                    onMouseEnter={() => setActiveDrinkIndex(idx)}
                    onFocus={() => setActiveDrinkIndex(idx)}
                    aria-label={`Select ${drink.title}`}
                    aria-pressed={isSelected}
                    className={`group relative aspect-square min-h-[56px] min-w-[56px] w-full overflow-hidden rounded-2xl border-2 transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
                      isSelected
                        ? "-translate-y-1 border-amber-700 ring-2 ring-amber-700/35 shadow-[0_8px_24px_rgba(180,100,30,0.3)] dark:border-gold dark:ring-gold/35 dark:shadow-[0_0_22px_rgba(212,162,74,0.4)]"
                        : "border-amber-900/15 opacity-90 hover:-translate-y-0.5 hover:border-amber-600/60 hover:opacity-100 dark:border-white/15 dark:hover:border-white/30"
                    }`}
                  >
                    <img
                      src={drink.thumb}
                      alt={drink.title}
                      width={120}
                      height={120}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleImageFallback(e, `${drink.title} ${drink.category}`)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </button>
                );
              })}
            </div>

            {/* Minimalist Social Icons (hidden on mobile to avoid overlapping hero thumbnails) */}
            <div className="mt-8 hidden md:flex items-center gap-4 text-xs text-ink-muted dark:text-ink-muted">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-amber-800 dark:hover:text-gold"
                aria-label="Instagram"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://pinterest.com"
                target="_blank"
                rel="noreferrer"
                className="text-sm font-bold transition-colors hover:text-amber-800 dark:hover:text-gold"
                aria-label="Pinterest"
              >
                P
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: THE CRAFT PHILOSOPHY (CONTINUOUS AUTO-SLIDER) */}
      <section className="relative overflow-hidden border-y border-amber-900/10 bg-linear-to-b from-[#FAF3E8] via-[#F2E6D5] to-[#FAF3E8] py-14 transition-colors dark:border-white/[0.06] dark:from-[#160B06] dark:via-[#1F1009] dark:to-[#160B06]">
        {/* Subtle Ambient Background Glows */}
        <div className="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-amber-400/15 blur-3xl dark:bg-gold/10" />
        <div className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-amber-700/10 blur-3xl dark:bg-caramel/10" />

        <div className="relative z-10 mx-auto max-w-7xl px-6">
          {/* Eyebrow, Headline & Subtitle */}
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-900/15 bg-white/75 px-4 py-1 text-xs font-bold uppercase tracking-[0.25em] text-amber-900 shadow-xs backdrop-blur-xs dark:border-white/10 dark:bg-white/[0.05] dark:text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              <span>The Craft Philosophy</span>
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl dark:text-ink">
              Four Pillars of Our Hearth
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-ink-muted dark:text-ink-muted">
              Hover any craft card to pause and explore the full ritual behind every cup and plate.
            </p>
          </div>
        </div>

        {/* Continuous Right-to-Left Marquee Slider (No Buttons, Pauses on Hover/Active) */}
        <div
          className="craft-marquee-wrapper relative z-10 mx-auto max-w-[1440px] overflow-hidden"
          onMouseLeave={() => setActivePillar(null)}
        >
          <div
            className="animate-craft-marquee flex w-max items-start py-5"
            style={activePillar ? { animationPlayState: "paused" } : undefined}
          >
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1 ? "true" : undefined}
                className="flex shrink-0 items-start gap-6 pr-6"
              >
                {[
                  {
                    title: "Direct-Trade Assam Tea",
                    desc: "Single-estate organic leaves simmered slowly in thick buffalo milk with cracked green cardamom and saffron.",
                    detail: "Steeped in hand-beaten brass kettles and poured from height into kiln-fired clay kulhads for natural aroma.",
                    badge: "100% Biodynamic Garden",
                    image: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80",
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                        <path d="M5 10h11v4a5.5 5.5 0 0 1-11 0v-4Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                        <path d="M16 11h1.5a2 2 0 0 1 0 4H16" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                        <path d="M4 19.5h13" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                        <path d="M8.5 6.5c0-1.2 1.2-1.8 1.2-3M12 6.5c0-1.2 1.2-1.8 1.2-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        <path d="M17.5 7.5c2.2 0 3.5-1.3 3.5-3.5-2.2 0-3.5 1.3-3.5 3.5Z" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                      </svg>
                    ),
                  },
                  {
                    title: "Calibrated 9-Bar Espresso",
                    desc: "Single-origin Colombian and Ethiopian beans roasted weekly, ground on demand, and extracted at 93.5°C.",
                    detail: "Precision 18g dose with 27-second extraction for syrupy hazelnut crema and balanced dark-cocoa sweetness.",
                    badge: "Dual-Boiler PID Precision",
                    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80",
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                        <ellipse cx="12" cy="12" rx="7.5" ry="5.5" transform="rotate(-25 12 12)" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.75" />
                        <path d="M6.8 15c2.4-2.1 3.8.6 5.2-.9 1.4-1.5 2.8 1.2 5.2-.9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        <circle cx="18.5" cy="5.5" r="2" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    ),
                  },
                  {
                    title: "Hearth Bakery & Savories",
                    desc: "Crispy golden samosas fried to order and sourdough chicken sandwiches prepared fresh every morning.",
                    detail: "48-hour fermented sourdough loaves, house-churned garlic aioli, and spiced potato fillings made from scratch.",
                    badge: "Baked Fresh Every Dawn",
                    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                        <path d="M4.5 15.5c0-4.4 3.3-8 7.5-8s7.5 3.6 7.5 8c0 1.4-1.1 2.5-2.5 2.5H7c-1.4 0-2.5-1.1-2.5-2.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
                        <path d="M9 8.2c.6 1.5.6 3.3 0 4.8M12 7.5c.6 1.8.6 3.8 0 5.5M15 8.2c.6 1.5.6 3.3 0 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    ),
                  },
                  {
                    title: "Living Room Sanctuary",
                    desc: "Acoustic vinyl records, deep velvet armchairs, ultra-fast 200 Mbps fiber internet, and quiet study sockets.",
                    detail: "Warm amber lighting, curated bookshelves, and dedicated power outlets at every corner booth for unhurried focus.",
                    badge: "High-Speed Study Outlets",
                    image: "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=800&q=80",
                    icon: (
                      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.75" />
                        <circle cx="12" cy="12" r="4.8" stroke="currentColor" strokeWidth="1.3" strokeDasharray="3 2" />
                        <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                      </svg>
                    ),
                  },
                ].map((pillar, idx) => {
                  const cardKey = `${dupIndex}-${idx}`;
                  const isFocused = activePillar === cardKey;
                  const isDimmed = activePillar !== null && !isFocused;
                  return (
                  <article
                    key={cardKey}
                    onMouseEnter={() => setActivePillar(cardKey)}
                    onMouseLeave={() => setActivePillar(null)}
                    onClick={() => setActivePillar((prev) => (prev === cardKey ? null : cardKey))}
                    className={`group/card relative flex w-[285px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-3xl border bg-white transition-[transform,border-color,box-shadow,opacity,filter] duration-300 sm:w-[310px] dark:bg-card ${
                      isFocused
                        ? "z-20 -translate-y-1.5 scale-[1.05] border-amber-700/70 shadow-2xl dark:border-gold/70"
                        : isDimmed
                        ? "z-0 scale-[0.97] border-amber-900/10 opacity-55 blur-[2px] dark:border-white/[0.05]"
                        : "z-10 border-amber-900/15 shadow-sm dark:border-white/[0.08]"
                    }`}
                  >
                    {/* Card Top Photo */}
                    <div className="relative h-36 w-full overflow-hidden bg-stone-900">
                      <img
                        src={pillar.image}
                        alt={pillar.title}
                        width={600}
                        height={288}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => handleImageFallback(e, pillar.title)}
                        className={`h-full w-full object-cover transition-transform duration-700 ${
                          isFocused ? "scale-105" : ""
                        }`}
                      />
                      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/60 via-black/15 to-transparent" />
                      <div className="absolute bottom-3 left-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/30 bg-white/95 text-amber-900 shadow-md dark:border-white/15 dark:bg-card dark:text-brand">
                        {pillar.icon}
                      </div>
                      <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-100">
                        {pillar.badge}
                      </span>
                    </div>

                    {/* Card Body + Hover/Click Detail Reveal */}
                    <div className="flex flex-col p-5">
                      <h3 className={`font-display text-lg font-bold transition-colors ${
                        isFocused ? "text-amber-800 dark:text-brand" : "text-ink dark:text-ink"
                      }`}>
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted dark:text-ink-muted">
                        {pillar.desc}
                      </p>

                      <div
                        className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ${
                          isFocused
                            ? "mt-3 grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <p className="overflow-hidden border-t border-amber-900/10 pt-2.5 text-xs leading-relaxed text-amber-900/90 dark:border-white/10 dark:text-amber-200/90">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  </article>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 3: SIGNATURE ALCHEMY (CURATED MENU WITH HIGH-RES PRODUCT PHOTOGRAPHY)             */}
      {/* ========================================================================================= */}
      <section id="menu-section" className="px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/15 bg-amber-100/60 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.22em] text-amber-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-brand">
              Handcrafted Menu
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl dark:text-ink">
              Signature Alchemy
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#4A382E] sm:text-base dark:text-[#D6CCC2]">
              Explore freshly roasted coffees, slow-simmered spiced teas, and savory bakery treats.
            </p>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {["All", "Coffee", "Chai", "Cold Drinks", "Snacks"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[44px] rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.07em] sm:tracking-wider transition-all duration-200 ${
                    activeCategory.toLowerCase() === cat.toLowerCase()
                      ? "bg-gradient-to-r from-amber-700 to-amber-900 text-white shadow-md dark:from-gold dark:to-caramel dark:text-espresso"
                      : "border border-amber-900/15 bg-white/70 text-ink-muted hover:bg-amber-100 dark:border-white/[0.08] dark:bg-transparent dark:text-ink-muted dark:hover:bg-gold/15"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Menu Grid with High-Resolution Photos */}
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item, idx) => (
              <motion.article
                key={item._id || item.name}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-amber-900/15 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-700 hover:shadow-xl dark:border-white/[0.06] dark:bg-card dark:hover:border-gold"
              >
                {/* Product Image with Hover Overlay */}
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full overflow-hidden bg-black/10">
                  <img
                    src={item.image}
                    alt={item.name}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, `${item.name} ${item.category}`)}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
                  />
                  <div className="absolute right-3.5 top-3.5 rounded-full bg-amber-900 px-3.5 py-1 text-xs font-bold text-white shadow dark:bg-gold dark:text-espresso">
                    Rs {item.price}
                  </div>
                  <div className="absolute left-3.5 top-3.5 rounded-full border border-black/10 bg-white/90 px-3 py-0.5 text-xs font-semibold text-ink backdrop-blur-md dark:border-white/20 dark:bg-black/75 dark:text-ink">
                    {item.category}
                  </div>

                  {/* Picture Hover Overlay with Instant Order Button */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 backdrop-blur-[2px] transition-all duration-300 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleOrderDrink(item)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-transform hover:scale-105 active:scale-95 dark:from-gold dark:to-caramel dark:text-espresso"
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5" />
                      Reserve with Order
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl font-bold text-ink group-hover:text-amber-800 transition-colors dark:text-ink dark:group-hover:text-gold">
                    {item.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-ink-muted line-clamp-2 dark:text-ink-muted">
                    {item.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-amber-900/10 pt-2 sm:pt-3 dark:border-white/[0.05]">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      className="inline-flex min-h-[44px] md:min-h-0 items-center gap-1.5 rounded-xl px-2 -ml-2 md:px-0 md:ml-0 text-[13px] md:text-xs font-semibold text-amber-800 hover:underline dark:text-brand"
                    >
                      <Info className="h-3.5 w-3.5" /> Recipe & notes
                    </button>
                    <Link
                      to="/menu"
                      className="inline-flex min-h-[44px] md:min-h-0 items-center rounded-xl px-2 -mr-2 md:px-0 md:mr-0 text-[13px] md:text-xs font-semibold text-ink-muted hover:text-amber-800 dark:text-ink-muted dark:hover:text-gold"
                    >
                      View all menu →
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 4: THE KADAK KETTLE & THE 9-BAR PULL (Duel-of-Crafts Exhibition)                  */}
      {/* ========================================================================================= */}
      {/* ========================================================================================= */}
      {/* SECTION 4: THE KADAK KETTLE & THE 9-BAR PULL                                              */}
      {/* ========================================================================================= */}
      <section className="relative overflow-hidden border-t border-amber-900/10 px-6 py-20 transition-colors dark:border-white/[0.05]">
        {/* Atmospheric Section Background */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=80"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-20 dark:opacity-15"
          />
          <div className="absolute inset-0 bg-[#F5EDE1]/90 dark:bg-[#140A05]/92" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/15 bg-white/80 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.22em] text-amber-900 dark:border-white/10 dark:bg-white/[0.06] dark:text-brand">
              Two Crafts · One Hearth
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold text-stone-900 sm:text-5xl dark:text-ink">
              The Kadak Kettle &amp; The 9-Bar Pull
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-800 sm:text-base dark:text-[#d6ccc2]">
              We unite the ancient patience of slow-boiled Indian tea with the calibrated precision
              of specialty Italian espresso extraction.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {/* Side A: Kadak Chai Ritual with Photo & Calibration Specs */}
            <div className="group flex flex-col justify-between overflow-hidden rounded-[2rem] border border-amber-900/15 bg-white/95 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/[0.08] dark:bg-card/95">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-stone-900">
                  <img
                    src="https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?auto=format&fit=crop&w=1000&q=85"
                    alt="The Kadak Chai Ritual"
                    width={900}
                    height={384}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, "Kadak Chai")}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/65 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 text-amber-900 shadow-md dark:bg-card dark:text-brand">
                    <Flame className="h-5 w-5" />
                  </div>
                  <span className="absolute right-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-100 backdrop-blur-xs">
                    Heritage Simmer
                  </span>
                </div>

                <div className="p-6 sm:p-7">
                  <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-ink">
                    The Kadak Chai Ritual
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-700 dark:text-ink-muted">
                    Single-estate Assam CTC tea leaves simmered gently in thick buffalo milk with hand-cracked cardamom, crushed ginger root, and saffron threads. Poured from height into porous clay kulhads for authentic kiln warmth.
                  </p>

                  {/* Micro-specs Exhibition Grid */}
                  <div className="mt-5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Boiling Method</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">100°C Brass Kettle</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Vessel Style</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">Kiln-Fired Clay Kulhad</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Tea Origin</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">Upper Assam Biodynamic</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Spices</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">Wild Saffron &amp; Cardamom</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mx-6 mb-6 flex items-center justify-between border-t border-amber-900/10 pt-3.5 text-xs font-semibold text-amber-900 sm:mx-7 dark:border-white/[0.06] dark:text-brand">
                <span>Slow Aeration Technique</span>
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>

            {/* Side B: Specialty Espresso Science with Photo & Calibration Specs */}
            <div className="group flex flex-col justify-between overflow-hidden rounded-[2rem] border border-amber-900/15 bg-white/95 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/[0.08] dark:bg-card/95">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-stone-900">
                  <img
                    src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1000&q=85"
                    alt="The Science of Slow Roasting"
                    width={900}
                    height={384}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, "Espresso")}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/65 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/95 text-amber-900 shadow-md dark:bg-card dark:text-brand">
                    <Gauge className="h-5 w-5" />
                  </div>
                  <span className="absolute right-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-100 backdrop-blur-xs">
                    Italian Extraction
                  </span>
                </div>

                <div className="p-6 sm:p-7">
                  <h3 className="font-display text-2xl font-bold text-stone-900 dark:text-ink">
                    The Science of Slow Roasting
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-stone-700 dark:text-ink-muted">
                    Single-origin Colombian and Ethiopian beans dialed in every morning. Extracted at 93.5°C and 9 bars of pressure to create velvety hazelnut micro-foam, caramel sweetness, and zero harsh bitterness.
                  </p>

                  {/* Micro-specs Exhibition Grid */}
                  <div className="mt-5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Pump Pressure</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">9.0 Bars Calibrated</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Water Temp</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">93.5°C Dual Boiler PID</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Bean Origin</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">Colombian Huila 100%</span>
                    </div>
                    <div className="rounded-2xl border border-amber-900/10 bg-amber-50/70 p-3 dark:border-white/[0.05] dark:bg-canvas/60">
                      <span className="block text-[11px] font-bold uppercase text-stone-600 dark:text-ink-muted">Shot Yield</span>
                      <span className="font-semibold text-stone-900 dark:text-ink">36g Silk in 27 Seconds</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mx-6 mb-6 flex items-center justify-between border-t border-amber-900/10 pt-3.5 text-xs font-semibold text-amber-900 sm:mx-7 dark:border-white/[0.06] dark:text-brand">
                <span>Rested 10 Days Post-Roast</span>
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 5: PINTEREST BENTO ATMOSPHERE GRID (A SPACE TO LINGER)                            */}
      {/* ========================================================================================= */}
      <section className="px-6 py-20 border-t border-amber-900/10 dark:border-white/[0.05]">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-amber-800 dark:text-brand">
              Atmosphere & Aesthetic
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl dark:text-ink">
              A Space to Linger
            </h2>
            <p className="mt-2 text-sm text-ink-muted dark:text-ink-muted">
              Natural sunlight, hand-hewn oak tables, and acoustic jazz spinning on vinyl.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 md:auto-rows-[260px]">
            {MOODBOARD_TILES.map((tile) => (
              <div
                key={tile.title}
                className={`group relative overflow-hidden rounded-[2.5rem] border border-amber-900/15 bg-black shadow-lg dark:border-white/[0.07] ${tile.span}`}
              >
                <img
                  src={tile.image}
                  alt={tile.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, `sanctuary ${tile.title}`)}
                  className="h-full min-h-[280px] sm:min-h-[240px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />
                <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/75 px-3.5 py-1 text-xs font-semibold text-gold backdrop-blur-md">
                  {tile.badge}
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white">
                  <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug">{tile.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/90">{tile.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 6: "LOVED BY DEVOTEES" (Editorial Coffeehouse Devotee Journal)                    */}
      {/* ========================================================================================= */}
      <section className="relative overflow-hidden border-t border-amber-900/10 bg-linear-to-b from-[#FAF3E8] via-[#F3E7D7] to-[#FAF3E8] px-6 py-20 transition-colors dark:border-white/[0.05] dark:from-[#160B06] dark:via-[#1E0F08] dark:to-[#160B06]">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[70%] -translate-x-1/2 rounded-full bg-amber-500/10 blur-3xl dark:bg-gold/10" />

        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-900/15 bg-white/80 px-4 py-1 text-xs font-bold uppercase tracking-[0.25em] text-amber-900 shadow-xs dark:border-white/10 dark:bg-white/[0.06] dark:text-brand">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Devotee Journal</span>
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl dark:text-ink">
              Loved by Devotees
            </h2>
            <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-stone-700 dark:text-ink-muted">
              Real reflections from regular visitors, remote creators, and weekend brunch enthusiasts.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-12">
            {/* Editorial Spotlight Card (7 cols) */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] border border-amber-900/15 bg-white p-7 shadow-xl sm:p-9 lg:col-span-7 dark:border-gold/25 dark:bg-card">
              <div className="pointer-events-none absolute -right-6 -top-6 text-amber-900/[0.04] dark:text-gold/[0.06]">
                <Quote className="h-36 w-36 rotate-180" />
              </div>

              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-linear-to-r from-amber-800 to-amber-950 px-3.5 py-1 text-xs font-bold text-white shadow-sm dark:from-gold dark:to-caramel dark:text-espresso-deep">
                    <Sparkles className="h-3.5 w-3.5" />
                    {SPOTLIGHT_PATRON.badge}
                  </span>
                  <div className="flex items-center gap-1 rounded-full border border-amber-900/10 bg-amber-50/80 px-3 py-1 text-amber-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-brand">
                    {[...Array(SPOTLIGHT_PATRON.rating)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>

                <blockquote className="mt-6 font-display text-lg italic leading-relaxed text-stone-900 sm:text-2xl dark:text-ink">
                  &ldquo;{SPOTLIGHT_PATRON.quote}&rdquo;
                </blockquote>
              </div>

              <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-amber-900/10 pt-5 dark:border-white/[0.08]">
                <div className="flex items-center gap-3.5">
                  <img
                    src={SPOTLIGHT_PATRON.avatar}
                    alt={SPOTLIGHT_PATRON.name}
                    width={52}
                    height={52}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, "avatar")}
                    className="h-13 w-13 rounded-full border-2 border-amber-700/50 object-cover shadow-md dark:border-gold/60"
                  />
                  <div>
                    <h4 className="font-display text-base font-bold text-stone-900 dark:text-ink">
                      {SPOTLIGHT_PATRON.name}
                    </h4>
                    <p className="text-xs font-medium text-stone-600 dark:text-ink-muted">
                      {SPOTLIGHT_PATRON.role}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900 dark:border-white/10 dark:bg-white/[0.06] dark:text-brand">
                  <Coffee className="h-3.5 w-3.5" />
                  {SPOTLIGHT_PATRON.favorite}
                </span>
              </div>
            </div>

            {/* Companion Patron Journal Cards (5 cols) */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              {COMPANION_PATRONS.map((patron) => (
                <div
                  key={patron.name}
                  className="group flex flex-1 flex-col justify-between rounded-[1.75rem] border border-amber-900/15 bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:border-amber-700/50 hover:shadow-xl dark:border-white/[0.08] dark:bg-card dark:hover:border-gold/40"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-amber-600 dark:text-brand">
                        {[...Array(patron.rating)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-white/[0.06] dark:text-brand">
                        {patron.badge}
                      </span>
                    </div>

                    <p className="text-sm italic leading-relaxed text-stone-700 dark:text-ink-muted">
                      &ldquo;{patron.quote}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/10 pt-4 dark:border-white/[0.06]">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={patron.avatar}
                        alt={patron.name}
                        width={40}
                        height={40}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => handleImageFallback(e, "avatar")}
                        className="h-10 w-10 rounded-full border border-amber-700/40 object-cover"
                      />
                      <div>
                        <h4 className="text-xs font-bold text-stone-900 dark:text-ink">
                          {patron.name}
                        </h4>
                        <p className="text-xs text-stone-600 dark:text-ink-muted">
                          {patron.role}
                        </p>
                      </div>
                    </div>

                    <span className="max-w-[150px] truncate rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:bg-white/[0.05] dark:text-brand">
                      {patron.favorite}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 7: LUXURY TABLE CONCIERGE (.field-icon-input & TimePicker)                        */}
      {/* ========================================================================================= */}
      <section id="reservation-section" ref={reservationRef} className="relative px-4 py-16 sm:px-6 sm:py-24 lg:px-8 border-t border-border-soft">
        <div className="mx-auto max-w-5xl">
          <motion.div {...reveal(0)} className="overflow-hidden rounded-2xl border border-border-soft bg-card shadow-xl">
            <div className="grid items-center md:grid-cols-5">
              <div className="relative h-56 w-full md:col-span-2 md:h-full md:min-h-[280px]">
                <img
                  src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80"
                  alt="Warmly lit cafe seating at ChaiBean"
                  loading="lazy"
                  decoding="async"
                  width={900}
                  height={600}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6 text-center md:col-span-3 md:p-10 md:text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-card-elevated px-3.5 py-1 text-xs font-bold uppercase tracking-[0.22em] text-brand">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Priority Seating</span>
                </div>
                <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                  Reserve Your Table
                </h2>
                <p className="mt-3 text-base text-ink-muted max-w-lg">
                  Secure your favorite booth or study corner in advance, or place a takeaway order for quick counter pickup.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <Link
                    to="/booking"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-linear-to-r from-amber-700 to-amber-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:brightness-110 dark:from-gold dark:to-caramel dark:text-espresso"
                  >
                    <span>Book a Table</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/booking?tab=takeaway"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border-soft bg-card-elevated px-6 py-3 text-sm font-semibold text-ink transition hover:border-brand/40"
                  >
                    <span>Order Takeaway</span>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* SECTION 8: HOURS OF WARMTH & CAFE SANCTUARY                                               */}
      {/* ========================================================================================= */}
      <section className="border-t border-amber-900/10 bg-[#F4EDE2] px-6 py-16 transition-colors dark:border-white/[0.06] dark:bg-card">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 sm:gap-8 md:grid-cols-3">
            {/* Card 1: Hours of Warmth */}
            <div className="flex h-full flex-col rounded-3xl border border-amber-900/15 bg-white p-6 sm:p-7 shadow-sm dark:border-white/[0.06] dark:bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-800 dark:text-brand">
                  <Clock className="h-5 w-5" />
                  <h3 className="font-display text-lg font-bold text-ink dark:text-ink">
                    Hours of Warmth
                  </h3>
                </div>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Open Now
                </span>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink-muted dark:text-ink-muted">
                <li className="flex justify-between gap-2 border-b border-amber-900/10 pb-2 dark:border-white/[0.04]">
                  <span>Mon – Thu</span>
                  <span className="font-semibold text-ink dark:text-ink">{CAFE_CONFIG.openingHours.weekday}</span>
                </li>
                <li className="flex justify-between gap-2 border-b border-amber-900/10 pb-2 dark:border-white/[0.04]">
                  <span>Fri – Sat</span>
                  <span className="font-semibold text-ink dark:text-ink">{CAFE_CONFIG.openingHours.weekend}</span>
                </li>
                <li className="flex justify-between gap-2 pt-0.5">
                  <span>Sunday</span>
                  <span className="font-semibold text-ink dark:text-ink">{CAFE_CONFIG.openingHours.sunday}</span>
                </li>
              </ul>
            </div>

            {/* Card 2: Neighborhood Location */}
            <div className="flex h-full flex-col rounded-3xl border border-amber-900/15 bg-white p-6 sm:p-7 shadow-sm dark:border-white/[0.06] dark:bg-card">
              <div className="flex items-center gap-2 text-amber-800 dark:text-brand">
                <MapPin className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold text-ink dark:text-ink">
                  Neighborhood Location
                </h3>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-ink-muted dark:text-ink-muted">
                ChaiBean Cafe, Plot 42-C, Artisan Roasters Lane, Commercial Phase 5.
              </p>
              <p className="mt-2 flex-1 text-xs text-ink-muted dark:text-ink-muted">
                Complimentary valet parking available during evening hours (6:00 PM – 11:00 PM).
              </p>
              <div className="mt-5">
                <a
                  href="https://maps.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 hover:underline dark:text-brand"
                >
                  <span>Open in Google Maps</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* Card 3: Sanctuary Amenities */}
            <div className="flex h-full flex-col rounded-3xl border border-amber-900/15 bg-white p-6 sm:p-7 shadow-sm dark:border-white/[0.06] dark:bg-card">
              <div className="flex items-center gap-2 text-amber-800 dark:text-brand">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="font-display text-lg font-bold text-ink dark:text-ink">
                  Sanctuary Amenities
                </h3>
              </div>
              <ul className="mt-5 space-y-2.5 text-xs text-ink-muted dark:text-ink-muted">
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-700 dark:bg-brand/70 shrink-0" />
                  Ultra-fast 200 Mbps fiber Wi-Fi throughout
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-700 dark:bg-brand/70 shrink-0" />
                  Quiet reading nooks & study power sockets at every booth
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-700 dark:bg-brand/70 shrink-0" />
                  Pet-friendly shaded outdoor garden patio
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-700 dark:bg-brand/70 shrink-0" />
                  Authentic kiln-fired earthen kulhad service for chai
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================================= */}
      {/* INGREDIENT & RECIPE MODAL                                                                 */}
      {/* ========================================================================================= */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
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
                className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-stone-100 hover:text-ink dark:text-ink-muted dark:hover:bg-white/10 dark:hover:text-cream"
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
                  <h3 className="font-display text-xl font-bold text-ink dark:text-ink">
                    {selectedItem.name}
                  </h3>
                  <span className="text-xs font-semibold text-amber-800 dark:text-brand">
                    Rs {selectedItem.price} · {selectedItem.category}
                  </span>
                </div>
              </div>

              <div className="mt-4 aspect-[16/9] w-full overflow-hidden rounded-2xl">
                <img
                  src={selectedItem.image}
                  alt={selectedItem.name}
                  width={480}
                  height={270}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={(e) => handleImageFallback(e, `${selectedItem.name} ${selectedItem.category}`)}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-4 space-y-3 text-xs leading-relaxed text-ink-muted dark:text-ink-muted">
                <p>
                  <strong className="text-ink dark:text-ink">Description:</strong> {selectedItem.description}
                </p>
                <p>
                  <strong className="text-ink dark:text-ink">Recipe Notes:</strong> {selectedItem.notes}
                </p>
              </div>

              <div className="mt-6 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleOrderDrink(selectedItem);
                    setSelectedItem(null);
                  }}
                  className="flex-1 rounded-full bg-gradient-to-r from-amber-700 to-amber-900 py-2.5 text-center text-xs font-bold text-white shadow hover:from-amber-800 hover:to-amber-950 dark:from-gold dark:to-caramel dark:text-espresso"
                >
                  Order This Item
                </button>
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

      {/* Mobile-only slim sticky bottom CTA (hidden when reservation section is on screen) */}
      {!reservationVisible && (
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