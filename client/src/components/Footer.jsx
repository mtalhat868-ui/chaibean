import { useState } from "react";
import { Link } from "react-router-dom";
import { Leaf, Heart, ArrowUpRight, Sparkles, Clock, MapPin } from "lucide-react";
import CAFE_CONFIG from "../lib/cafeConfig";

const LOGO_SRC = `${import.meta.env.BASE_URL}chaibean-logo.svg`;

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <footer className="relative overflow-hidden border-t border-border-soft bg-linear-to-b from-card-elevated to-latte/50 text-ink transition-colors duration-300 dark:from-canvas dark:to-espresso-deep">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[80%] max-w-3xl -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />

      {/* Upper Footer Grid */}
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 sm:gap-y-10 lg:grid-cols-12 lg:gap-10">

          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-5">
            <Link to="/" className="group inline-flex items-center gap-2.5 text-ink">
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-brand/30 bg-card-elevated shadow-sm transition-transform duration-300 group-hover:scale-105 dark:border-white/15">
                {logoFailed ? (
                  <Sparkles className="h-5 w-5 text-brand" />
                ) : (
                  <img
                    src={LOGO_SRC}
                    alt="ChaiBean"
                    width={44}
                    height={44}
                    loading="lazy"
                    decoding="async"
                    onError={() => setLogoFailed(true)}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <div className="flex flex-col">
                <span className="font-display text-xl sm:text-2xl font-bold tracking-tight leading-none text-stone-900 dark:text-ink">
                  Chai<span className="text-brand">Bean</span>
                </span>
                <span className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-stone-700 dark:text-[#c7bab0]">
                  Artisan Roastery &amp; Chai
                </span>
              </div>
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-relaxed text-stone-700 line-clamp-2 sm:line-clamp-none dark:text-[#c7bab0]">
              An artisanal cafe where slow-roasted Colombian beans meet authentic roadside
              Kadak Chai. Simmered in brass kettles, pulled at 9 bars of pressure, and served
              with quiet warmth.
            </p>

            <div className="mt-3.5 sm:mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-white/70 px-3 py-1 sm:py-1.5 font-medium text-brand shadow-2xs backdrop-blur-xs dark:bg-white/5">
                <Leaf className="h-3.5 w-3.5 shrink-0" /> Direct-Trade Assam
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-white/70 px-3 py-1 sm:py-1.5 font-medium text-brand shadow-2xs backdrop-blur-xs dark:bg-white/5">
                <Sparkles className="h-3.5 w-3.5 shrink-0" /> 100% Single Origin
              </span>
            </div>
          </div>

          {/* Quick Nav */}
          <div className="col-span-1 lg:col-span-2">
            <h4 className="font-display text-sm sm:text-base font-bold tracking-wide text-[#24140E] dark:text-[#F5F0E8]">
              Explore
            </h4>
            <ul className="mt-2.5 sm:mt-4 space-y-1.5 sm:space-y-2 text-sm">
              {[
                { to: "/", label: "Home Sanctuary" },
                { to: "/menu", label: "Signature Menu" },
                { to: "/booking", label: "Book a Table" },
                { to: "/about", label: "Our Roasting Story" },
                { to: "/track", label: "Track Order" },
                { to: "/report", label: "Feedback" },
              ].map(({ to, label }) => {
                const isFeedback = to === "/report";
                return (
                  <li key={to} className={isFeedback ? "pt-1" : undefined}>
                    <Link
                      to={to}
                      className={
                        isFeedback
                          ? "group inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-100/75 px-3 py-1 text-xs font-semibold text-amber-900 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-800/40 hover:bg-amber-200/80 dark:border-brand/30 dark:bg-white/[0.06] dark:text-brand dark:hover:border-brand/60 dark:hover:bg-white/[0.12]"
                          : "group inline-flex items-center gap-1.5 py-0.5 font-medium text-[#4A382E] transition-colors hover:text-amber-900 dark:text-[#C7BAB0] dark:hover:text-brand"
                      }
                    >
                      <span
                        className={
                          isFeedback
                            ? "h-1.5 w-1.5 rounded-full bg-amber-700 transition-transform duration-200 group-hover:scale-125 dark:bg-brand"
                            : "h-1.5 w-1.5 rounded-full bg-amber-700/50 transition-all group-hover:w-2.5 group-hover:bg-amber-800 dark:bg-brand/40 dark:group-hover:bg-brand"
                        }
                      />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Social */}
          <div className="col-span-1 lg:col-span-2 lg:order-last">
            <h4 className="font-display text-base font-bold tracking-wide text-stone-900 dark:text-ink">
              Social Visuals
            </h4>
            <p className="mt-2.5 text-xs leading-relaxed text-stone-700 dark:text-ink-muted">
              Moody pours, vinyl sessions, and evening roasts.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              <a
                href={CAFE_CONFIG.socials.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-between gap-2 rounded-full border border-border-soft bg-white/75 px-3.5 py-2 text-xs font-semibold text-brand shadow-2xs transition hover:border-brand/40 hover:bg-white dark:bg-white/5 dark:hover:bg-white/10"
              >
                <span>Pinterest</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href={CAFE_CONFIG.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center justify-between gap-2 rounded-full border border-border-soft bg-white/75 px-3.5 py-2 text-xs font-semibold text-brand shadow-2xs transition hover:border-brand/40 hover:bg-white dark:bg-white/5 dark:hover:bg-white/10"
              >
                <span>Instagram</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </div>

          {/* Hours */}
          <div className="col-span-2 lg:col-span-3 rounded-2xl border border-border-soft bg-white/65 p-4 sm:p-5 shadow-xs backdrop-blur-xs dark:bg-card/80">
            <div className="flex items-center justify-between gap-2">
              <h4 className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-semibold tracking-wide text-ink">
                <Clock className="h-4 w-4 text-brand" />
                <span>Hours of Warmth</span>
              </h4>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Open Daily
              </span>
            </div>
            <div className="mt-3 sm:mt-4 space-y-1.5 sm:space-y-2.5 text-xs leading-relaxed text-ink-muted">
              {[
                { days: "Mon – Thu", hours: CAFE_CONFIG.openingHours.weekday },
                { days: "Fri – Sat", hours: CAFE_CONFIG.openingHours.weekend },
                { days: "Sunday", hours: CAFE_CONFIG.openingHours.sunday },
              ].map(({ days, hours }, i, arr) => (
                <div
                  key={days}
                  className={`flex items-center justify-between gap-2 pb-1.5 ${i < arr.length - 1 ? "border-b border-border-soft" : ""}`}
                >
                  <span>{days}</span>
                  <span className="font-semibold text-brand text-right">{hours}</span>
                </div>
              ))}
            </div>
            <div className="mt-2.5 pt-2 border-t border-border-soft flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span>Artisan Quarter, Lane 42</span>
            </div>
          </div>
        </div>

            {/* Bottom Strip */}
        <div className="mt-6 sm:mt-12 flex flex-col items-center justify-between gap-2 sm:gap-3 border-t border-border-soft pt-5 sm:pt-8 text-center text-xs text-stone-700 sm:flex-row sm:text-left dark:text-[#c7bab0]">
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
