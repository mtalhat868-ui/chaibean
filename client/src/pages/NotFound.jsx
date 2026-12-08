import { Link } from "react-router-dom";
import { Coffee, ArrowLeft, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[75vh] w-full flex-col items-center justify-center px-6 pt-28 pb-20 sm:pt-32 text-center">
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-900/10 text-amber-800 shadow-inner dark:bg-[#C8956A]/10 dark:text-[#C8956A]">
        <Coffee className="h-10 w-10 animate-pulse" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-amber-800 dark:text-[#C8956A]">
        Error 404 · Page Not Found
      </span>

      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl dark:text-[#EDE8DF]">
        This Cup is Empty
      </h1>

      <p className="mt-4 max-w-md text-sm text-stone-600 sm:text-base dark:text-stone-400">
        The table or menu item you are looking for has moved, been renamed, or does not exist in our café sanctuary.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-700 to-amber-900 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-md transition hover:from-amber-800 hover:to-amber-950 dark:from-[#C8956A] dark:to-[#B88655] dark:text-[#0D0906]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Roastery
        </Link>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 rounded-2xl border border-amber-900/15 bg-white/60 px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-stone-800 backdrop-blur-sm transition hover:bg-stone-100 dark:border-white/10 dark:bg-white/5 dark:text-stone-200 dark:hover:bg-white/10"
        >
          <Search className="h-4 w-4" />
          Explore Menu
        </Link>
      </div>
    </div>
  );
}
