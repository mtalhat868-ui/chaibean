import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Camera, Bookmark } from "lucide-react";
import CAFE_CONFIG from "../lib/cafeConfig";
import Button from "./ui/Button";
import ThemeToggle from "./ui/ThemeToggle";

export default function Footer({ dark, toggleDark }) {
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative overflow-hidden border-t border-border-soft bg-surface-2/60 text-ink transition-colors duration-300">
      {/* Subtle candlelight glow in dark mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-56 w-[70%] max-w-3xl -translate-x-1/2 rounded-full bg-[var(--cb-lamp-glow)] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        {/* Top Editorial Closing Statement */}
        <div className="flex flex-col items-start justify-between gap-8 border-b border-border-soft pb-14 md:flex-row md:items-end">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
              Artisan Quarter · Lane 42
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[0.98] tracking-[-0.02em] text-ink sm:text-6xl lg:text-7xl">
              Come sit. <em className="font-normal italic text-brand">Stay awhile.</em>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button to="/booking" size="lg" magnetic rightIcon={<ArrowUpRight className="h-4 w-4" />}>
              Reserve a Table
            </Button>
            <Button to="/menu" variant="ghost" size="lg">
              View Menu
            </Button>
          </div>
        </div>

        {/* Clean 2-Column Link Grid + Socials & Controls */}
        <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-5">
            <Link to="/" className="font-display text-2xl font-semibold tracking-tight text-ink">
              Chai<span className="text-brand">Bean</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
              Slow-simmered Assam chai in earthen kulhads, calibrated 9-bar single-origin espresso, and unhurried evenings in Lahore.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href={CAFE_CONFIG.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="ChaiBean on Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface text-ink transition hover:border-brand hover:text-brand"
              >
                <Camera className="h-4 w-4" strokeWidth={1.75} />
              </a>
              <a
                href={CAFE_CONFIG.socials.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="ChaiBean on Pinterest"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border-soft bg-surface text-ink transition hover:border-brand hover:text-brand"
              >
                <Bookmark className="h-4 w-4" strokeWidth={1.75} />
              </a>
              {typeof toggleDark === "function" && (
                <ThemeToggle dark={dark} toggleDark={toggleDark} />
              )}
            </div>
          </div>

          {/* Column 1: Explore */}
          <div className="lg:col-span-3">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.18em] text-ink-muted">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium">
              {[
                { to: "/", label: "Home" },
                { to: "/menu", label: "Signature Alchemy" },
                { to: "/booking", label: "Reserve a Table" },
                { to: "/booking?tab=takeaway", label: "Takeaway Order" },
                { to: "/about", label: "Our Story" },
                { to: "/track", label: "Track Order" },
                { to: "/report", label: "Feedback" },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-ink transition-colors hover:text-brand"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Visit */}
          <div className="lg:col-span-4">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.18em] text-ink-muted">
              Visit
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Address</dt>
                <dd className="font-medium text-ink">Artisan Quarter, Lane 42 · Lahore</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Hours of Warmth</dt>
                <dd className="font-medium text-ink">
                  Open Daily · {CAFE_CONFIG.openingHours.weekday}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Telephone</dt>
                <dd>
                  <a
                    href={`tel:${CAFE_CONFIG.phone.replace(/\s+/g, "")}`}
                    className="font-medium text-brand hover:underline"
                  >
                    {CAFE_CONFIG.phone}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Quiet Copyright & Back to Top */}
        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border-soft pt-6 text-xs text-ink-muted sm:flex-row">
          <p>© {currentYear} ChaiBean Café &amp; Roastery. All rights reserved.</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-soft bg-surface px-3.5 py-1.5 font-semibold text-ink transition hover:border-brand hover:text-brand"
          >
            <span>Back to top</span>
            <ArrowUp className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </footer>
  );
}
