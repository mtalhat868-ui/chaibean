// =================================================================================================
// [COMMIT] refactor(footer): Refined dark-theme palette — espresso bg, ivory text, copper accents
// RATIONALE: Gold reduced to sparingly used accent only. Footer bg deepened, text uses warm ivory.
// =================================================================================================

import { useState } from "react";
import { Link } from "react-router-dom";
import { Leaf, Heart, ArrowUpRight, Sparkles, Clock, MapPin } from "lucide-react";
import CAFE_CONFIG from "../lib/cafeConfig";

const LOGO_SRC = `${import.meta.env.BASE_URL}chaibean-logo.svg`;

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <footer className="relative overflow-hidden border-t border-amber-900/15 bg-gradient-to-b from-[#F4EDE2] to-[#EDE2D2] text-stone-800 transition-colors duration-300 dark:border-white/[0.08] dark:from-[#0D0905] dark:to-[#080503] dark:text-[#EDE8DF]">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[80%] max-w-3xl -translate-x-1/2 rounded-full bg-amber-600/10 blur-3xl dark:bg-[#C8956A]/10" />

      {/* Upper Footer Grid */}
      <div className="relative mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-14">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:gap-y-10 lg:grid-cols-12 lg:gap-10">

          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-5">
            <Link to="/" className="group inline-flex items-center gap-2.5 text-stone-900 dark:text-[#EDE8DF]">
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-700/30 bg-gradient-to-br from-[#edd9c0] to-[#f7eedf] shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-white/15 dark:from-[#2a1a10] dark:to-[#1a0e08]">
                {logoFailed ? (
                  <Sparkles className="h-5 w-5 text-amber-800 dark:text-[#C8956A]" />
                ) : (
                  <img
                    src={LOGO_SRC}
                    alt="ChaiBean"
                    onError={() => setLogoFailed(true)}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-none">
                  Chai<span className="text-amber-700 dark:text-[#C8956A]">Bean</span>
                </span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-amber-800/80 dark:text-[#8C7B70]">
                  Artisan Roastery &amp; Chai
                </span>
              </div>
            </Link>

            <p className="mt-3 max-w-sm text-xs sm:text-sm leading-relaxed text-stone-600 line-clamp-2 sm:line-clamp-none dark:text-[#9A8878]">
              An artisanal cafe where slow-roasted Colombian beans meet authentic roadside
              Kadak Chai. Simmered in brass kettles, pulled at 9 bars of pressure, and served
              with quiet warmth.
            </p>

            <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-800/20 bg-white/70 px-2.5 py-1 sm:px-3 sm:py-1.5 font-medium text-amber-900 shadow-2xs backdrop-blur-xs dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C8956A]">
                <Leaf className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" /> Direct-Trade Assam
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-800/20 bg-white/70 px-2.5 py-1 sm:px-3 sm:py-1.5 font-medium text-amber-900 shadow-2xs backdrop-blur-xs dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C8956A]">
                <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" /> 100% Single Origin
              </span>
            </div>
          </div>

          {/* Quick Nav */}
          <div className="col-span-1 lg:col-span-2">
            <h4 className="font-display text-sm sm:text-base font-semibold tracking-wide text-stone-900 dark:text-[#EDE8DF]">
              Explore
            </h4>
            <ul className="mt-2.5 sm:mt-4 space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
              {[
                { to: "/", label: "Home Sanctuary" },
                { to: "/menu", label: "Signature Menu" },
                { to: "/booking", label: "Book a Table" },
                { to: "/about", label: "Our Roasting Story" },
                { to: "/track", label: "Track Order" },
                { to: "/report", label: "Feedback" },
              ].map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="group inline-flex items-center gap-1.5 py-0.5 text-stone-600 transition-colors hover:text-amber-800 dark:text-[#8C7B70] dark:hover:text-[#C8956A]"
                  >
                    <span className="h-1 w-1 rounded-full bg-amber-700/40 transition-all group-hover:w-2 group-hover:bg-amber-700 dark:bg-[#C8956A]/40 dark:group-hover:bg-[#C8956A]" />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social */}
          <div className="col-span-1 lg:col-span-2 lg:order-last">
            <h4 className="font-display text-base font-semibold tracking-wide text-stone-900 dark:text-[#EDE8DF]">
              Social Visuals
            </h4>
            <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-[#7A6A5A]">
              Moody pours, vinyl sessions, and evening roasts.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={CAFE_CONFIG.socials.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-between gap-2 rounded-xl border border-amber-900/15 bg-white/75 px-3 py-2 text-xs font-semibold text-amber-900 shadow-2xs transition hover:border-amber-700/40 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C8956A] dark:hover:border-[#C8956A]/40 dark:hover:bg-white/[0.07]"
              >
                <span>Pinterest</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href={CAFE_CONFIG.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-between gap-2 rounded-xl border border-amber-900/15 bg-white/75 px-3 py-2 text-xs font-semibold text-amber-900 shadow-2xs transition hover:border-amber-700/40 hover:bg-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C8956A] dark:hover:border-[#C8956A]/40 dark:hover:bg-white/[0.07]"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </div>

          {/* Hours */}
          <div className="col-span-2 lg:col-span-3 rounded-2xl border border-amber-900/12 bg-white/65 p-3.5 sm:p-5 shadow-xs backdrop-blur-xs dark:border-white/[0.08] dark:bg-[#16100b]/80">
            <div className="flex items-center justify-between gap-2">
              <h4 className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-semibold tracking-wide text-stone-900 dark:text-[#EDE8DF]">
                <Clock className="h-4 w-4 text-amber-700 dark:text-[#C8956A]" />
                <span>Hours of Warmth</span>
              </h4>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Open Daily
              </span>
            </div>
            <div className="mt-3 sm:mt-4 space-y-1.5 sm:space-y-2.5 text-xs leading-relaxed text-stone-700 dark:text-[#A69587]">
              {[
                { days: "Mon – Thu", hours: CAFE_CONFIG.openingHours.weekday },
                { days: "Fri – Sat", hours: CAFE_CONFIG.openingHours.weekend },
                { days: "Sunday", hours: CAFE_CONFIG.openingHours.sunday },
              ].map(({ days, hours }, i, arr) => (
                <div
                  key={days}
                  className={`flex items-center justify-between gap-2 pb-1.5 ${i < arr.length - 1 ? "border-b border-amber-900/10 dark:border-white/[0.06]" : ""}`}
                >
                  <span>{days}</span>
                  <span className="font-semibold text-amber-800 dark:text-[#C8956A] text-right">{hours}</span>
                </div>
              ))}
            </div>
            <div className="mt-2.5 pt-2 border-t border-amber-900/10 dark:border-white/[0.06] flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-[#7A6A5A]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-[#C8956A]" />
              <span>Artisan Quarter, Lane 42</span>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="mt-6 sm:mt-12 flex flex-col items-center justify-between gap-2 sm:gap-3 border-t border-amber-900/10 pt-5 sm:pt-8 text-center text-[11px] sm:text-xs text-stone-500 sm:flex-row sm:text-left dark:border-white/[0.06] dark:text-[#6E5E54]">
          <p>
            © {currentYear} ChaiBean Cafe &amp; Roastery. Handcrafted with precision.
          </p>
          <p className="flex items-center gap-1">
            Brewed with <Heart className="h-3.5 w-3.5 text-amber-700 dark:text-[#C8956A] fill-current" /> for tea &amp; coffee devotees
          </p>
        </div>
      </div>
    </footer>
  );
}
