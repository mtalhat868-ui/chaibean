import { CheckCircle2, Clock, XCircle, RotateCcw } from "lucide-react";

const STANDARD_STEPS = [
  { key: "pending", label: "Received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
];

export default function StatusTimeline({ status = "pending", mode = "order" }) {
  const current = String(status).toLowerCase();
  const steps =
    mode === "booking"
      ? [
          { key: "pending", label: "Requested" },
          { key: "confirmed", label: "Confirmed" },
        ]
      : STANDARD_STEPS;

  if (current === "rejected" || current === "cancelled" || current === "returned") {
    const isReturned = current === "returned";
    return (
      <div
        className={`flex items-center gap-3 rounded-2xl border p-3.5 text-xs ${
          isReturned
            ? "border-violet-500/25 bg-violet-500/10 text-violet-800 dark:text-violet-300"
            : "border-rose-500/25 bg-rose-500/10 text-rose-800 dark:text-rose-300"
        }`}
      >
        {isReturned ? (
          <RotateCcw className="h-4 w-4 shrink-0" />
        ) : (
          <XCircle className="h-4 w-4 shrink-0" />
        )}
        <div>
          <p className="font-bold capitalize">Status: {current}</p>
          <p className="opacity-80">
            {isReturned
              ? "Order was completed and subsequently marked as returned."
              : `This ${mode === "booking" ? "reservation" : "order"} is closed as ${current}.`}
          </p>
        </div>
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === current)
  );

  return (
    <div aria-label="Status timeline" className="overflow-x-auto rounded-2xl border border-amber-900/10 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.03] p-3 sm:p-4">
      <div className="flex min-w-[260px] items-center justify-between gap-2">
        {steps.map((step, idx) => {
          const done = idx <= activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <div key={step.key} className="flex flex-1 items-center">
              <div className="flex flex-col items-center text-center min-w-[52px] sm:min-w-[64px]">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition ${
                    done
                      ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#0d0906]"
                      : "border-stone-300 dark:border-white/20 bg-white dark:bg-[#16100b] text-stone-400"
                  } ${isCurrent ? "ring-4 ring-emerald-500/20" : ""}`}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-3.5 w-3.5" />}
                </div>
                <span
                  className={`mt-1.5 text-[11px] font-semibold ${
                    done
                      ? "text-stone-900 dark:text-[#f5f0e8]"
                      : "text-stone-500 dark:text-[#a69587]"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`mx-1 h-0.5 flex-1 rounded-full ${
                    idx < activeIdx
                      ? "bg-emerald-600 dark:bg-emerald-500"
                      : "bg-stone-200 dark:bg-white/10"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
