import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import Button from "../components/ui/Button";
import SectionHeading from "../components/ui/SectionHeading";
import { handleImageFallback } from "../lib/imagePlaceholders";
import { usePageMeta } from "../lib/usePageMeta";

const EASE_EXPO = [0.22, 1, 0.36, 1];

const CHAPTERS = [
  {
    index: "01",
    title: "The kettle",
    text: "Doors open after the milk has already come to a slow boil. Cardamom is cracked by hand, and the chai is poured from height so the foam arrives on its own.",
    image:
      "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=900&q=80",
    alt: "A clay cup of milky chai on a wooden table",
  },
  {
    index: "02",
    title: "The roast",
    text: "Beans are roasted in small lots and left to rest before they reach the grinder. We taste every batch. If the sweetness is not there, it does not go on the bar.",
    image:
      "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80",
    alt: "Roasted coffee beans",
  },
  {
    index: "03",
    title: "The pull",
    text: "Espresso is dialed in each morning: pressure, temperature, and a shot that finishes sweet. The barista watches the crema, not the clock.",
    image:
      "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80",
    alt: "Barista pulling espresso",
  },
];

export default function About() {
  usePageMeta({
    title: "Our Story — ChaiBean Artisan Café & Roastery",
    description:
      "Discover the craft behind ChaiBean's slow-simmered chais and small-batch roasted coffee.",
  });

  const prefersReducedMotion = useReducedMotion();
  const reveal = (delay = 0) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { duration: 0.65, delay, ease: EASE_EXPO },
        };

  return (
    <article className="w-full overflow-x-clip pb-24 pt-28 sm:pt-36">
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-end gap-10 px-5 sm:px-8 lg:grid-cols-12">
        <motion.div className="lg:col-span-5" {...reveal(0)}>
          <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
            ChaiBean · Since the first kettle
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.75rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.02em] text-ink">
            Our <em className="font-normal italic text-brand">Story.</em>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
            One counter for two rituals. A slow pot of chai on the left, a careful espresso on the right, and a room that lets you stay.
          </p>
        </motion.div>

        <motion.figure className="relative lg:col-span-7" {...reveal(0.08)}>
          <div className="overflow-hidden rounded-[28px] border border-border-soft shadow-[var(--shadow-lg)]">
            <img
              src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=85"
              alt="Sunlit cafe interior with wooden tables"
              width={1600}
              height={900}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => handleImageFallback(e, "sanctuary")}
              className="cb-photo h-[320px] w-full object-cover sm:h-[440px]"
            />
          </div>
          <figcaption className="mt-3 text-xs font-medium text-ink-muted">
            Morning light on the oak tables at Lane 42, before the first rush.
          </figcaption>
        </motion.figure>
      </section>

      {/* Editorial Collage & Quote */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12">
        <motion.div className="relative lg:col-span-5" {...reveal(0)}>
          <img
            src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=1000&q=80"
            alt="Coffee grinder and beans on the bar"
            width={1000}
            height={1200}
            loading="lazy"
            decoding="async"
            onError={(e) => handleImageFallback(e, "coffee")}
            className="cb-photo h-[340px] w-[86%] rounded-t-[160px] rounded-b-[28px] border border-border-soft object-cover shadow-[var(--shadow-md)] sm:h-[480px]"
          />
          <img
            src="https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=700&q=80"
            alt="Espresso pouring into a demitasse"
            width={320}
            height={384}
            loading="lazy"
            decoding="async"
            onError={(e) => handleImageFallback(e, "coffee")}
            className="cb-photo absolute bottom-4 right-0 h-36 w-32 rounded-[22px] border-4 border-canvas object-cover shadow-[var(--shadow-lg)] sm:h-48 sm:w-40"
          />
        </motion.div>

        <motion.div className="lg:col-span-6 lg:col-start-7" {...reveal(0.1)}>
          <blockquote className="font-display text-2xl font-normal italic leading-snug text-ink sm:text-3xl">
            “We kept the menu short so every cup could be made the long way.”
          </blockquote>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-ink-muted">
            <p>
              ChaiBean began with a roadside doodh patti and a better espresso than the one down the street. Both stayed. The board is still coffee, chai, a few cold drinks, and snacks that belong next to a cup.
            </p>
            <p>
              Nothing here is rushed for the sake of a line. Milk is steamed for the drink in front of you. Tea is simmered until it smells like cardamom, not like a timer going off.
            </p>
          </div>
          <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-border-soft pt-6">
            {[
              ["12", "cups on the board"],
              ["9 bar", "espresso, every shot"],
              ["11 PM", "last kettle of the day"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="font-display text-2xl font-semibold text-brand">{value}</dt>
                <dd className="mt-1 text-xs text-ink-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </section>

      {/* Three Quiet Steps */}
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-20">
        <SectionHeading
          eyebrow="How a cup is made"
          title="Three quiet"
          italicWord="steps."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {CHAPTERS.map((chapter, index) => (
            <motion.article
              key={chapter.index}
              className="group overflow-hidden rounded-[24px] border border-border-soft bg-surface shadow-[var(--shadow-sm)]"
              {...reveal(index * 0.08)}
            >
              <div className="aspect-[16/11] overflow-hidden">
                <img
                  src={chapter.image}
                  alt={chapter.alt}
                  width={900}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => handleImageFallback(e, chapter.title)}
                  className="cb-photo h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <p className="text-[11px] font-bold tracking-[0.2em] text-brand">
                  {chapter.index}
                </p>
                <h3 className="mt-1 font-display text-2xl font-semibold text-ink">
                  {chapter.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{chapter.text}</p>
              </div>
            </motion.article>
          ))}
        </div>

        <div className="mt-14 flex justify-center">
          <Button to="/booking" size="lg" magnetic rightIcon={<ArrowUpRight className="h-4 w-4" />}>
            Reserve Your Table
          </Button>
        </div>
      </section>
    </article>
  );
}
