import { Coffee, ArrowLeft, Search } from "lucide-react";
import Button from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] w-full flex-col items-center justify-center px-5 pb-20 pt-32 text-center">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-border-soft bg-surface-2 text-brand shadow-[var(--shadow-sm)]">
        <Coffee className="h-9 w-9" strokeWidth={1.5} />
      </div>

      <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand">
        404 · Page Not Found
      </p>

      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-ink sm:text-6xl">
        This cup is <em className="font-normal italic text-brand">empty.</em>
      </h1>

      <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
        The table or brew you are looking for has moved or does not exist in our sanctuary.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
        <Button to="/" size="lg" leftIcon={<ArrowLeft className="h-4 w-4" />}>
          Back to Roastery
        </Button>
        <Button to="/menu" variant="ghost" size="lg" leftIcon={<Search className="h-4 w-4" />}>
          Explore Menu
        </Button>
      </div>
    </div>
  );
}
