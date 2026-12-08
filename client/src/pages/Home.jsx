import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Wifi,
  Disc3,
  PlugZap,
  BookOpen,
  Quote,
  Camera,
  Bookmark,
  X,
} from "lucide-react";
import { apiFetch } from "../lib/mediaUrl";
import { CAFE_CONFIG } from "../lib/cafeConfig";
import { usePageMeta } from "../lib/usePageMeta";
import { handleImageFallback, getProductImage } from "../lib/imagePlaceholders";
import Button from "../components/ui/Button";
import Marquee from "../components/ui/Marquee";
import SectionHeading from "../components/ui/SectionHeading";
import Rating from "../components/ui/Rating";
import MenuCard from "../components/MenuCard";
import ItemDetailSheet from "../components/ItemDetailSheet";

const EASE_EXPO = [0.22, 1, 0.36, 1];
const CATEGORIES = ["All", "Coffee", "Chai", "Cold Drinks", "Snacks"];

const HERO_DRINKS = [
  {
    id: "iced-latte",
    dbName: "Caramel Latte",
    category: "Coffee",
    title: "Iced Caramel Latte",
    shortLabel: "Iced Latte",
    desc: "Double-ristretto house espresso poured over cold milk, crystal ice, and burnt-sugar caramel.",
    defaultPrice: 550,
    glow: "rgba(224, 138, 74, 0.28)",
    image: `${import.meta.env.BASE_URL}iced-latte-hero.jpg`,
    thumb: `${import.meta.env.BASE_URL}iced-latte-hero.jpg`,
  },
  {
    id: "doodh-patti",
    dbName: "Doodh Patti",
    category: "Chai",
    title: "Royal Kadak Doodh Patti",
    shortLabel: "Doodh Patti",
    desc: "Whole Assam CTC leaves simmered slow in buffalo milk with cracked green cardamom and saffron.",
    defaultPrice: 200,
    glow: "rgba(233, 162, 59, 0.28)",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=900&q=85",
    thumb: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "kashmiri-chai",
    dbName: "Kashmiri Chai",
    category: "Chai",
    title: "Gulabi Noon Chai",
    shortLabel: "Noon Chai",
    desc: "Slow-aerated mountain pink tea churned with sweet cream, sea salt, and toasted pistachio slivers.",
    defaultPrice: 350,
    glow: "rgba(217, 118, 128, 0.24)",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85",
    thumb: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "dark-mocha",
    dbName: "Cold Coffee",
    category: "Cold Drinks",
    title: "Dark Mocha & Iced Cocoa",
    shortLabel: "Cold Brew",
    desc: "Single-origin espresso folded into melted dark cacao, chilled cream, and crushed ice.",
    defaultPrice: 480,
    glow: "rgba(160, 85, 45, 0.28)",
    image: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85",
    thumb: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=240&q=80",
  },
];

const CRAFT_PILLARS = [
  {
    num: "01",
    title: "Bakery & Savories",
    copy: "Laminated croissants, sourdough toasties, and crisp spiced samosas baked fresh every dawn.",
    detail: "In-House Hearth Oven",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1000&q=85",
  },
  {
    num: "02",
    title: "Living Room Sanctuary",
    copy: "Warm oak tables, low-volume vinyl jazz, and sunlit corners built for unhurried hours.",
    detail: "Quiet Booths & Vinyl",
    image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=85",
  },
  {
    num: "03",
    title: "Kadak Chai Ritual",
    copy: "Assam leaves boiled with hand-crushed cardamom and poured from height into earthen kulhads.",
    detail: "Slow-Simmered Brass Kettle",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=1000&q=85",
  },
  {
    num: "04",
    title: "Calibrated 9-Bar Espresso",
    copy: "Single-origin Colombian and Ethiopian lots dialed in each morning for sweet hazelnut crema.",
    detail: "Dual-Boiler PID Precision",
    image: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1000&q=85",
  },
];

const FALLBACK_MENU = [
  {
    _id: "fb-1",
    name: "Caramel Latte",
    category: "Coffee",
    price: 550,
    description: "Smooth double-ristretto with silky steamed milk foam and house caramel drizzle.",
    image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80",
    notes: "Single-origin Colombian beans extracted at 9 bars of pressure.",
  },
  {
    _id: "fb-2",
    name: "Doodh Patti",
    category: "Chai",
    price: 200,
    description: "Classic creamy milk tea slow-simmered in buffalo milk with cardamom and ginger.",
    image: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    notes: "Served in an earthen clay kulhad for natural kiln warmth.",
  },
  {
    _id: "fb-3",
    name: "Espresso",
    category: "Coffee",
    price: 350,
    description: "Rich and bold single-origin double shot extracted at 9 bars.",
    image: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80",
    notes: "Colombian Huila beans extracted with thick hazelnut crema.",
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
    description: "Fresh crushed garden mint, zesty key lime, cane sugar, and chilled soda.",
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

const TESTIMONIALS = [
  {
    quote:
      "The Doodh Patti in an authentic earthen kulhad is poetry. You taste the kiln-fired warmth and hand-cracked cardamom in every single sip.",
    name: "Zainab Malik",
    role: "Interior Architect · Daily Regular",
    tried: "Royal Kadak Doodh Patti",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80",
    rating: 5,
  },
  {
    quote:
      "Single-origin Colombian beans pulled at 9 bars yield a hazelnut crema you normally only find in Milan. The quiet booths are my favorite writing desk.",
    name: "Farhan Siddiqui",
    role: "Author & Coffee Connoisseur",
    tried: "Caramel Latte",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80",
    rating: 5,
  },
  {
    quote:
      "The Gulabi Noon Chai with roasted almond slivers is unmatched anywhere in Lahore. Vinyl jazz and warm lighting make 10 PM feel like home.",
    name: "Ayesha Qureshi",
    role: "Brand Strategist · Weekend Guest",
    tried: "Kashmiri Noon Chai",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
    rating: 5,
  },
];

const GALLERY_TILES = [
  {
    title: "Morning Oak & Velvet",
    caption: "Morning light on the oak tables, before the first rush.",
    image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80",
    tall: true,
  },
  {
    title: "9-Bar Crema",
    caption: "Colombian Huila dialed in for thick hazelnut crema.",
    image: "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80",
    tall: false,
  },
  {
    title: "Brass Kettle Simmer",
    caption: "Hand-crushed cardamom steep in slow-boiled milk.",
    image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80",
    tall: false,
  },
  {
    title: "10 PM Candlelight",
    caption: "Warm incandescent glow, vinyl records, and calm conversations.",
    image: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80",
    tall: true,
  },
  {
    title: "Dawn Hearth",
    caption: "Flaky butter croissants pulled straight from the stone deck.",
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
    tall: false,
  },
];

const SANCTUARY_FEATURES = [
  { icon: Disc3, label: "Vinyl Evenings", detail: "Curated jazz & acoustic" },
  { icon: Wifi, label: "Fast Fiber WiFi", detail: "Seamless remote work" },
  { icon: PlugZap, label: "Power at Every Booth", detail: "USB-C & universal outlets" },
  { icon: BookOpen, label: "Quiet Study Booths", detail: "Warm, focused corners" },
];

function getTodayRowIndex() {
  const day = new Date().getDay(); // 0 = Sun, 1-4 = Mon-Thu, 5-6 = Fri-Sat
  if (day === 0) return 2;
  if (day === 5 || day === 6) return 1;
  return 0;
}

export default function Home() {
  usePageMeta({
    title: "ChaiBean — Artisan Café & Roastery Sanctuary",
    description:
      "Brewed slow. Poured with soul. Experience slow-simmered Assam chai, 9-bar single-origin espresso, and intimate table reservations at ChaiBean.",
  });

  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [activeDrinkIdx, setActiveDrinkIdx] = useState(0);
  const [menuItems, setMenuItems] = useState(FALLBACK_MENU);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedItem, setSelectedItem] = useState(null);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [pausedCarousel, setPausedCarousel] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const activeDrink = HERO_DRINKS[activeDrinkIdx];
  const todayIdx = getTodayRowIndex();

  // Fetch live menu items from backend
  useEffect(() => {
    let active = true;
    apiFetch("/api/menu")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setMenuItems(
            data.map((item) => ({
              ...item,
              image: getProductImage(item),
              notes: item.notes || item.description || "Artisanal recipe prepared fresh to order.",
            }))
          );
        }
      })
      .catch(() => {
        // Fallback remains active seamlessly
      });
    return () => {
      active = false;
    };
  }, []);

  // Autoplay testimonials slowly, pause on touch/hover
  useEffect(() => {
    if (pausedCarousel || prefersReducedMotion) return undefined;
    const id = setInterval(() => {
      setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length);
    }, 6500);
    return () => clearInterval(id);
  }, [pausedCarousel, prefersReducedMotion]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIdx === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i + 1) % GALLERY_TILES.length);
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) => (i - 1 + GALLERY_TILES.length) % GALLERY_TILES.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx]);

  const getDrinkPrice = (drink) => {
    const found = menuItems.find(
      (m) => m.name.toLowerCase() === (drink.dbName || drink.title || "").toLowerCase()
    );
    return found ? Number(found.price) : drink.defaultPrice;
  };

  const categoryCounts = useMemo(() => {
    const counts = { All: menuItems.length };
    CATEGORIES.forEach((cat) => {
      if (cat !== "All") {
        counts[cat] = menuItems.filter(
          (i) => (i.category || "").toLowerCase() === cat.toLowerCase()
        ).length;
      }
    });
    return counts;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    if (activeCategory === "All") return menuItems;
    return menuItems.filter(
      (i) => (i.category || "").toLowerCase() === activeCategory.toLowerCase()
    );
  }, [menuItems, activeCategory]);

  const reveal = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 28 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.18 },
          transition: { duration: 0.6, delay, ease: EASE_EXPO },
        };

  return (
    <div className="relative w-full overflow-x-clip">
      {/* ===================================================================== */}
      {/* 1. HERO: "The Ritual" — Full-Viewport Editorial Showcase              */}
      {/* ===================================================================== */}
      <section className="relative flex min-h-[100svh] w-full items-center overflow-hidden px-5 pb-16 pt-28 sm:px-8 sm:pt-32 lg:px-12">
        {/* Dynamic Drink-Tinted Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 65% 45%, ${activeDrink.glow}, transparent 60%)`,
          }}
        />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left: Giant Editorial Headline + CTAs */}
          <div className="order-2 text-center lg:order-1 lg:col-span-6 lg:text-left">
            {/* Live Status Chip */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE_EXPO }}
              className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface/80 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[var(--shadow-xs)] backdrop-blur-md"
            >
              <span className="h-2 w-2 rounded-full bg-cardamom animate-pulse" />
              <span>Open Now · Closes 11 PM</span>
            </motion.div>

            {/* Line-by-line Masked Editorial Headline */}
            <h1 className="mt-6 font-display text-[clamp(3rem,6.5vw,5.75rem)] font-semibold leading-[0.96] tracking-[-0.03em] text-ink">
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={prefersReducedMotion ? false : { y: "100%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.85, ease: EASE_EXPO }}
                >
                  Brewed <em className="font-normal italic text-brand">slow.</em>
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={prefersReducedMotion ? false : { y: "100%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.85, delay: 0.12, ease: EASE_EXPO }}
                >
                  Poured with <em className="font-normal italic text-brand">soul.</em>
                </motion.span>
              </span>
            </h1>

            {/* Active Drink Copy & Live Price */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDrink.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: EASE_EXPO }}
                className="mt-6"
              >
                <div className="flex flex-wrap items-baseline justify-center gap-3 lg:justify-start">
                  <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
                    {activeDrink.category}
                  </span>
                  <span className="text-ink-muted">·</span>
                  <span className="font-display text-lg font-semibold text-ink">
                    {activeDrink.title}
                  </span>
                  <span className="font-display text-lg font-semibold text-brand">
                    Rs {getDrinkPrice(activeDrink)}
                  </span>
                </div>
                <p className="mx-auto mt-2.5 max-w-md text-base leading-relaxed text-ink-muted lg:mx-0">
                  {activeDrink.desc}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Primary & Ghost CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5 lg:justify-start">
              <Button
                to="/booking"
                size="lg"
                magnetic
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Reserve a Table
              </Button>
              <Button to="/booking?tab=takeaway" variant="ghost" size="lg">
                Order Takeaway
              </Button>
            </div>

            {/* Interactive Circular Drink Selector */}
            <div className="mt-10 flex flex-col items-center gap-3 lg:items-start">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                Select Tonight&apos;s Pour
              </span>
              <div className="flex items-center gap-3">
                {HERO_DRINKS.map((drink, idx) => {
                  const selected = idx === activeDrinkIdx;
                  return (
                    <button
                      key={drink.id}
                      type="button"
                      onClick={() => setActiveDrinkIdx(idx)}
                      aria-label={`Preview ${drink.title}`}
                      aria-pressed={selected}
                      className={`group relative flex flex-col items-center gap-1.5 focus-visible:outline-none`}
                    >
                      <span
                        className={`relative block h-14 w-14 overflow-hidden rounded-full border-2 transition-all duration-300 sm:h-16 sm:w-16 ${
                          selected
                            ? "scale-105 border-brand shadow-[var(--shadow-md)]"
                            : "border-border-soft opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={drink.thumb}
                          alt={drink.shortLabel}
                          width={64}
                          height={64}
                          className="cb-photo h-full w-full object-cover"
                          onError={(e) => handleImageFallback(e, drink.category)}
                        />
                      </span>
                      <span
                        className={`text-[11px] font-semibold transition-colors ${
                          selected ? "text-brand" : "text-ink-muted"
                        }`}
                      >
                        {drink.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Arched Cinematic Product Showcase + Rising Steam + Rotating Stamp */}
          <div className="order-1 relative flex items-center justify-center lg:order-2 lg:col-span-6">
            <div className="relative w-full max-w-[340px] sm:max-w-[420px] lg:max-w-[460px]">
              {/* Warm Lamp Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full opacity-80 blur-3xl transition-colors duration-700"
                style={{ background: activeDrink.glow }}
              />

              {/* Subtle Rising SVG Steam Wisps */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 80"
                fill="none"
                className="pointer-events-none absolute -top-10 left-1/2 z-20 h-16 w-28 -translate-x-1/2 opacity-70"
              >
                <path
                  d="M35 72 C28 50, 46 34, 36 12"
                  stroke="var(--cb-saffron)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="animate-steam-1"
                />
                <path
                  d="M60 76 C52 48, 72 32, 62 6"
                  stroke="var(--cb-brand)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="animate-steam-2"
                />
                <path
                  d="M85 72 C78 50, 94 36, 86 14"
                  stroke="var(--cb-saffron)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="animate-steam-3"
                />
              </svg>

              {/* Arched Hero Frame */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDrink.id}
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: -12 }}
                  transition={{ type: "spring", stiffness: 260, damping: 26 }}
                  data-cursor="Reserve"
                  onClick={() =>
                    navigate("/booking", {
                      state: {
                        prefillNote: `Table order for: ${activeDrink.title} (Rs ${getDrinkPrice(activeDrink)})`,
                      },
                    })
                  }
                  className="group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-t-[220px] rounded-b-[40px] border border-border-soft bg-surface-2 shadow-[var(--shadow-lg)]"
                >
                  <img
                    src={activeDrink.image}
                    alt={activeDrink.title}
                    width={520}
                    height={650}
                    fetchPriority="high"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, `${activeDrink.title} ${activeDrink.category}`)}
                    className="cb-photo h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-linear-to-t from-[#0E0907]/70 via-[#0E0907]/20 to-transparent" />
                  <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-white">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-saffron">
                        {activeDrink.category}
                      </p>
                      <p className="font-display text-xl font-semibold">{activeDrink.title}</p>
                    </div>
                    <span className="font-display text-xl font-semibold text-saffron">
                      Rs {getDrinkPrice(activeDrink)}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Rotating Circular Stamp Badge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 -right-3 z-20 hidden h-24 w-24 items-center justify-center rounded-full border border-border-soft bg-surface/90 shadow-[var(--shadow-sm)] backdrop-blur-md sm:flex"
              >
                <svg viewBox="0 0 100 100" className="animate-slow-spin h-20 w-20 text-ink">
                  <defs>
                    <path
                      id="cb-stamp-path"
                      d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
                    />
                  </defs>
                  <text className="fill-current text-[9.5px] font-bold uppercase tracking-[0.22em]">
                    <textPath href="#cb-stamp-path">
                      SLOW-BREWED · SINCE 2026 ·
                    </textPath>
                  </text>
                </svg>
                <span className="absolute h-2.5 w-2.5 rounded-full bg-brand" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. MARQUEE TRUST BAND                                                 */}
      {/* ===================================================================== */}
      <Marquee />

      {/* ===================================================================== */}
      {/* 3. CRAFT PHILOSOPHY — Sticky Apple-Style Storytelling + Mobile Snap   */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-32">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Sticky Editorial Lead */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <SectionHeading
                eyebrow="The Craft Philosophy"
                title="Four rituals behind every"
                italicWord="cup."
                subtitle="From dawn-baked viennoiserie to slow-boiled Assam kettles and 9-bar single-origin pulls, nothing here is rushed."
              />
              <div className="mt-8 hidden items-center gap-3 lg:flex">
                <Button to="/about" variant="outline" rightIcon={<ArrowUpRight className="h-4 w-4" />}>
                  Read Our Story
                </Button>
              </div>
            </div>
          </div>

          {/* Full-Bleed Story Cards (Horizontal Scroll-Snap on Mobile, Vertical Stack on Desktop) */}
          <div className="lg:col-span-7">
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
              {CRAFT_PILLARS.map((pillar, idx) => (
                <motion.article
                  key={pillar.num}
                  {...reveal(idx * 0.07)}
                  className="group relative aspect-[4/5] w-[80vw] max-w-[330px] shrink-0 snap-center overflow-hidden rounded-[28px] border border-border-soft bg-surface-2 shadow-[var(--shadow-md)] lg:w-full lg:max-w-none"
                >
                  <img
                    src={pillar.image}
                    alt={pillar.title}
                    width={700}
                    height={875}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, pillar.title)}
                    className="cb-photo h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#0E0907]/90 via-[#0E0907]/30 to-transparent" />

                  {/* Top Number & Pill */}
                  <div className="absolute left-5 right-5 top-5 flex items-center justify-between">
                    <span className="font-display text-3xl font-semibold text-white/90">
                      {pillar.num}
                    </span>
                    <span className="rounded-full border border-white/20 bg-[#0E0907]/55 px-3 py-1 text-[11px] font-semibold text-saffron backdrop-blur-md">
                      {pillar.detail}
                    </span>
                  </div>

                  {/* Bottom Copy */}
                  <div className="absolute inset-x-5 bottom-5 text-white">
                    <h3 className="font-display text-2xl font-semibold leading-tight">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/80">
                      {pillar.copy}
                    </p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. SIGNATURE ALCHEMY MENU                                             */}
      {/* ===================================================================== */}
      <section id="menu-section" className="border-t border-border-soft bg-surface-2/40 py-20 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <SectionHeading
              eyebrow="Signature Alchemy"
              title="Brewed fresh to"
              italicWord="order."
              subtitle="Tap any cup to inspect tasting notes and preparation, or add straight to your takeaway bag."
            />
            <Button to="/menu" variant="outline" rightIcon={<ArrowUpRight className="h-4 w-4" />}>
              Full Menu Board
            </Button>
          </div>

          {/* Sticky Horizontally Scrollable Segmented Control */}
          <div className="sticky top-20 z-30 -mx-5 mt-8 bg-canvas/85 px-5 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-full sm:border sm:border-border-soft sm:bg-surface/80 sm:px-2 sm:py-2">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                      active ? "text-white dark:text-espresso-deep" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="homeMenuTab"
                        className="absolute inset-0 rounded-full bg-brand shadow-[var(--shadow-xs)]"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white/20" : "bg-surface-2 text-ink-muted"
                      }`}
                    >
                      {categoryCounts[cat] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu Grid (First card featured on desktop when All is selected) */}
          <motion.div layout className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredItems.slice(0, 8).map((item, idx) => (
                <MenuCard
                  key={item._id || item.name}
                  item={item}
                  index={idx}
                  featured={activeCategory === "All" && idx === 0}
                  onShowNotes={setSelectedItem}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. STORY / EXPERIENCE — Editorial Collage & Sanctuary Amenities       */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-32">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Asymmetric Overlapping Collage */}
          <motion.div {...reveal(0)} className="relative lg:col-span-6">
            <div className="relative aspect-[4/5] w-[82%] overflow-hidden rounded-t-[180px] rounded-b-[28px] border border-border-soft shadow-[var(--shadow-lg)]">
              <img
                src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=900&q=85"
                alt="Roastery counter and coffee grinder"
                width={720}
                height={900}
                loading="lazy"
                decoding="async"
                className="cb-photo h-full w-full object-cover"
                onError={(e) => handleImageFallback(e, "sanctuary")}
              />
            </div>
            <div className="absolute -bottom-6 right-0 aspect-[4/5] w-[46%] overflow-hidden rounded-[24px] border-4 border-canvas shadow-[var(--shadow-lg)] sm:bottom-8">
              <img
                src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=85"
                alt="Freshly poured latte art"
                width={400}
                height={500}
                loading="lazy"
                decoding="async"
                className="cb-photo h-full w-full object-cover"
                onError={(e) => handleImageFallback(e, "coffee")}
              />
            </div>
          </motion.div>

          {/* Pull Quote + Heritage Copy + Sanctuary Grid */}
          <motion.div {...reveal(0.1)} className="lg:col-span-6">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
              The Living Room Sanctuary
            </p>
            <blockquote className="mt-4 font-display text-3xl font-normal italic leading-[1.2] text-ink sm:text-4xl">
              “We kept the board short so every cup could be made the long way.”
            </blockquote>
            <p className="mt-5 text-base leading-relaxed text-ink-muted">
              ChaiBean began with a roadside doodh patti kettle and a 9-bar espresso grouphead side by side. Milk is steamed for the cup in front of you; tea is simmered until the whole room smells of green cardamom.
            </p>

            {/* Tidy 2x2 Sanctuary Amenities */}
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SANCTUARY_FEATURES.map(({ icon: Icon, label, detail }) => (
                <div
                  key={label}
                  className="flex items-start gap-3.5 rounded-[20px] border border-border-soft bg-surface p-4 shadow-[var(--shadow-xs)]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-brand">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{label}</p>
                    <p className="text-xs text-ink-muted">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. TESTIMONIALS — Swipeable Quote Carousel                            */}
      {/* ===================================================================== */}
      <section
        className="border-y border-border-soft bg-surface-2/50 py-20 sm:py-28"
        onMouseEnter={() => setPausedCarousel(true)}
        onMouseLeave={() => setPausedCarousel(false)}
        onTouchStart={() => setPausedCarousel(true)}
      >
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Patron Journal"
              title="Notes from the"
              italicWord="tables."
            />
            {/* Placeholder summary clearly labeled */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface px-4 py-2 text-xs font-semibold text-ink">
              <Rating value={5} size="sm" />
              <span>4.9 · 1,200+ cups served monthly</span>
            </div>
          </div>

          <div className="relative mt-10 overflow-hidden rounded-[28px] border border-border-soft bg-surface p-7 shadow-[var(--shadow-md)] sm:p-12">
            <Quote className="h-10 w-10 text-saffron opacity-70" strokeWidth={1.5} />

            <AnimatePresence mode="wait">
              <motion.div
                key={testimonialIdx}
                initial={prefersReducedMotion ? false : { opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, x: -24 }}
                transition={{ duration: 0.4, ease: EASE_EXPO }}
                className="mt-5"
              >
                <p className="font-display text-2xl font-normal italic leading-snug text-ink sm:text-3xl">
                  “{TESTIMONIALS[testimonialIdx].quote}”
                </p>

                <div className="mt-8 flex flex-col justify-between gap-4 border-t border-border-soft pt-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={TESTIMONIALS[testimonialIdx].avatar}
                      alt={TESTIMONIALS[testimonialIdx].name}
                      width={48}
                      height={48}
                      loading="lazy"
                      className="cb-photo h-12 w-12 rounded-full object-cover border border-border-soft"
                      onError={(e) => handleImageFallback(e, "avatar")}
                    />
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {TESTIMONIALS[testimonialIdx].name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {TESTIMONIALS[testimonialIdx].role}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-border-soft bg-surface-2 px-3 py-1 text-xs font-semibold text-brand">
                      Tried: {TESTIMONIALS[testimonialIdx].tried}
                    </span>
                    <Rating value={TESTIMONIALS[testimonialIdx].rating} size="sm" />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Carousel Controls */}
            <div className="mt-6 flex items-center justify-between">
              <div className="flex gap-2">
                {TESTIMONIALS.map((t, i) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setTestimonialIdx(i)}
                    aria-label={`Show testimonial ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === testimonialIdx ? "w-7 bg-brand" : "w-2 bg-border-mid"
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTestimonialIdx(
                      (i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length
                    )
                  }
                  aria-label="Previous testimonial"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface text-ink transition hover:border-brand hover:text-brand"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length)}
                  aria-label="Next testimonial"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface text-ink transition hover:border-brand hover:text-brand"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. SOCIAL VISUALS GALLERY — Masonry Grid + Lightbox                   */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Social Visuals"
            title="Inside the"
            italicWord="sanctuary."
            subtitle="Moody pours, vinyl sessions, and evening roasts from Lane 42."
          />
          <div className="flex items-center gap-3">
            <a
              href={CAFE_CONFIG.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border-soft bg-surface px-4 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              <Camera className="h-4 w-4" />
              <span>Instagram</span>
            </a>
            <a
              href={CAFE_CONFIG.socials.pinterest}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border-soft bg-surface px-4 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
            >
              <Bookmark className="h-4 w-4" />
              <span>Pinterest</span>
            </a>
          </div>
        </div>

        {/* Masonry Columns */}
        <div className="mt-10 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
          {GALLERY_TILES.map((tile, idx) => (
            <motion.figure
              key={tile.title}
              {...reveal(idx * 0.05)}
              data-cursor="View"
              onClick={() => setLightboxIdx(idx)}
              className={`group relative break-inside-avoid cursor-pointer overflow-hidden rounded-[24px] border border-border-soft bg-surface-2 shadow-[var(--shadow-sm)] ${
                tile.tall ? "aspect-[4/5]" : "aspect-[4/3]"
              }`}
            >
              <img
                src={tile.image}
                alt={tile.title}
                width={800}
                height={tile.tall ? 1000 : 600}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => handleImageFallback(e, "sanctuary")}
                className="cb-photo h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <figcaption className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-[#0E0907]/85 via-[#0E0907]/20 to-transparent p-5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <p className="font-display text-lg font-semibold text-white">{tile.title}</p>
                <p className="mt-1 text-xs text-white/80">{tile.caption}</p>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 8. HOURS OF WARMTH & LOCATION                                         */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 sm:pb-32">
        <div className="grid overflow-hidden rounded-[28px] border border-border-soft bg-surface shadow-[var(--shadow-md)] lg:grid-cols-12">
          {/* Left: Hours & Address */}
          <div className="p-7 sm:p-10 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
                <Clock className="h-4 w-4" strokeWidth={1.75} />
                Hours of Warmth
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cardamom/15 px-3 py-1 text-xs font-semibold text-cardamom">
                <span className="h-2 w-2 rounded-full bg-cardamom animate-pulse" />
                Open Now · Last Kettle 11 PM
              </span>
            </div>

            <h2 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Visit us at <em className="font-normal italic text-brand">Lane 42.</em>
            </h2>

            <div className="mt-6 space-y-2">
              {[
                { days: "Monday – Thursday", hours: CAFE_CONFIG.openingHours.weekday },
                { days: "Friday – Saturday", hours: CAFE_CONFIG.openingHours.weekend },
                { days: "Sunday", hours: CAFE_CONFIG.openingHours.sunday },
              ].map((row, idx) => {
                const isToday = idx === todayIdx;
                return (
                  <div
                    key={row.days}
                    className={`flex items-center justify-between rounded-[14px] px-4 py-3 text-sm ${
                      isToday
                        ? "border border-border-mid bg-surface-2 font-semibold text-ink"
                        : "text-ink-muted"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {row.days}
                      {isToday && (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold uppercase text-white dark:text-espresso-deep">
                          Today
                        </span>
                      )}
                    </span>
                    <span className={isToday ? "text-brand" : ""}>{row.hours}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border-soft pt-6">
              <div className="flex items-center gap-2.5 text-sm text-ink">
                <MapPin className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />
                <span>Artisan Quarter, Lane 42 · Gulberg III, Lahore</span>
              </div>
              <a
                href={CAFE_CONFIG.socials.maps}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-deep dark:text-espresso-deep"
              >
                <span>Get Directions</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right: Stylized Illustrated Architectural Map Block */}
          <div className="relative min-h-[280px] bg-surface-2 lg:col-span-5">
            <svg
              viewBox="0 0 400 360"
              className="h-full w-full object-cover"
              aria-label="Stylized map of ChaiBean at Artisan Quarter, Lane 42"
            >
              <rect width="400" height="360" fill="var(--cb-surface-2)" />
              {/* Subtle Architectural Grid */}
              <g stroke="var(--cb-border-soft)" strokeWidth="1.5" fill="none">
                <path d="M0 90 H400 M0 180 H400 M0 270 H400" />
                <path d="M90 0 V360 M200 0 V360 M310 0 V360" />
                <path d="M40 360 L240 0" strokeDasharray="6 6" />
              </g>
              {/* Main Boulevard */}
              <path
                d="M0 210 Q180 175 400 195"
                stroke="var(--cb-border-mid)"
                strokeWidth="12"
                fill="none"
              />
              <path
                d="M200 0 Q215 170 195 360"
                stroke="var(--cb-border-mid)"
                strokeWidth="8"
                fill="none"
              />
              {/* Location Pin */}
              <circle cx="204" cy="182" r="34" fill="var(--cb-brand)" opacity="0.14" />
              <circle cx="204" cy="182" r="14" fill="var(--cb-brand)" />
              <circle cx="204" cy="182" r="5" fill="#FFFFFF" />
              <text
                x="204"
                y="236"
                textAnchor="middle"
                fill="var(--cb-ink)"
                fontSize="13"
                fontWeight="700"
                fontFamily="var(--font-display)"
              >
                ChaiBean · Lane 42
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* Item Detail Sheet Modal */}
      <ItemDetailSheet item={selectedItem} onClose={() => setSelectedItem(null)} />

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0E0907]/90 p-5 backdrop-blur-lg"
            role="dialog"
            aria-modal="true"
            aria-label="Gallery preview"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close gallery preview"
              className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl overflow-hidden rounded-[24px] bg-surface shadow-2xl"
            >
              <img
                src={GALLERY_TILES[lightboxIdx].image}
                alt={GALLERY_TILES[lightboxIdx].title}
                className="cb-photo max-h-[70vh] w-full object-cover"
              />
              <div className="flex items-center justify-between gap-4 p-5">
                <div>
                  <h3 className="font-display text-xl font-semibold text-ink">
                    {GALLERY_TILES[lightboxIdx].title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {GALLERY_TILES[lightboxIdx].caption}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIdx(
                        (i) => (i - 1 + GALLERY_TILES.length) % GALLERY_TILES.length
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft text-ink hover:border-brand"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setLightboxIdx((i) => (i + 1) % GALLERY_TILES.length)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft text-ink hover:border-brand"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
