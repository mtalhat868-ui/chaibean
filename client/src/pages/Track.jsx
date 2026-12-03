import { useState } from "react";
import { motion } from "motion/react";
import {
  Search,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RotateCcw,
  Armchair,
  Receipt,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import Button from "../components/ui/Button";
import { apiRequest } from "../lib/apiClient";
import { usePageMeta } from "../lib/usePageMeta";

const ORDER_PATTERN = /^CB-\d{4}-\d{6}$/;

const TIMELINE_STEPS = [
  { key: "pending", label: "Order Received", desc: "Ticket queued for baristas" },
  { key: "confirmed", label: "Preparing", desc: "Brewing and artisan plating" },
  { key: "ready", label: "Ready for Pickup", desc: "Fresh and waiting at the counter" },
  { key: "completed", label: "Completed", desc: "Picked up or served" },
];

export default function Track() {
  usePageMeta({
    title: "Track Order — ChaiBean",
    description: "Track your ChaiBean order status in real time with your order number and contact verification.",
  });
  const [orderNumberInput, setOrderNumberInput] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [clientError, setClientError] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [apiError, setApiError] = useState("");

  function validateInput(val, contact) {
    const trimmed = val.trim().toUpperCase();
    if (!trimmed) {
      return "Please enter your order number.";
    }
    if (!ORDER_PATTERN.test(trimmed)) {
      return "Format should be CB-YYYY-###### (e.g. CB-2026-123456).";
    }
    if (!contact || !contact.trim()) {
      return "Please enter the email or phone number used for the order.";
    }
    return "";
  }

  async function handleSearch(e) {
    e.preventDefault();
    setApiError("");
    const err = validateInput(orderNumberInput, contactInput);
    if (err) {
      setClientError(err);
      return;
    }
    setClientError("");
    setLoading(true);

    const cleanNum = orderNumberInput.trim().toUpperCase();
    const contact = contactInput.trim();
    const params = new URLSearchParams();
    if (contact.includes("@")) params.set("email", contact);
    else params.set("phone", contact);

    try {
      const { data } = await apiRequest(`/api/orders/${encodeURIComponent(cleanNum)}?${params.toString()}`);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setApiError(
        err.status === 404
          ? "We could not find this order. Please verify the order number and contact details."
          : err.message || "Unable to reach the café server. Please check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const status = (order?.status || "").toLowerCase();
  const isTerminalNegative = ["rejected", "cancelled", "returned"].includes(status);

  function getStepIndex(currentStatus) {
    if (currentStatus === "pending") return 0;
    if (currentStatus === "confirmed") return 1;
    if (currentStatus === "ready") return 2;
    if (currentStatus === "completed") return 3;
    return -1;
  }

  const currentStep = getStepIndex(status);

  return (
    <article className="min-h-screen bg-[#FAF7F2] text-stone-900 transition-colors duration-300 dark:bg-[#0D0906] dark:text-[#EDE8DF]">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-amber-900/10 px-4 pt-32 pb-16 sm:px-8 sm:pt-36 sm:pb-20 dark:border-white/5">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/20 bg-amber-700/5 px-3.5 py-1 text-xs font-semibold tracking-wider text-amber-800 uppercase dark:border-[#C4956A]/30 dark:bg-[#C4956A]/10 dark:text-[#C4956A]">
            <Package className="h-3.5 w-3.5" /> Live Order Concierge
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl text-stone-900 dark:text-[#EDE8DF]">
            Track Your Order
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-[#A69587]">
            Check the real-time preparation status of your freshly pulled espresso, slow-steeped chai, and artisan treats.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mx-auto mt-8 max-w-2xl">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
                <input
                  type="text"
                  value={orderNumberInput}
                  onChange={(e) => {
                    setOrderNumberInput(e.target.value.toUpperCase());
                    if (clientError) setClientError("");
                  }}
                  placeholder="e.g. CB-2026-123456"
                  className="w-full rounded-2xl border border-stone-300 bg-white py-3.5 pl-11 pr-4 text-sm font-semibold tracking-wide uppercase placeholder:normal-case placeholder:font-normal placeholder:text-stone-400 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/20 dark:border-white/10 dark:bg-[#1A130E] dark:text-[#EDE8DF] dark:placeholder:text-stone-600 dark:focus:border-[#C4956A]"
                />
              </div>
              <input
                type="text"
                value={contactInput}
                onChange={(e) => {
                  setContactInput(e.target.value);
                  if (clientError) setClientError("");
                }}
                placeholder="Phone or Email"
                className="w-full md:w-48 rounded-2xl border border-stone-300 bg-white py-3.5 px-4 text-sm placeholder:text-stone-400 focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/20 dark:border-white/10 dark:bg-[#1A130E] dark:text-[#EDE8DF] dark:placeholder:text-stone-600 dark:focus:border-[#C4956A]"
              />
              <Button
                type="submit"
                size="md"
                isLoading={loading}
                className="shrink-0"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Track Order
              </Button>
            </div>

            {clientError && (
              <p className="mt-2.5 text-left text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {clientError}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="mx-auto max-w-4xl px-6 py-12 sm:px-8">
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-3 border-amber-800/20 border-t-amber-800 dark:border-[#C4956A]/20 dark:border-t-[#C4956A]" />
            <p className="mt-4 text-sm font-semibold tracking-wide text-stone-500 uppercase dark:text-stone-400">
              Locating ticket on café line...
            </p>
          </div>
        )}

        {/* API Error Notification */}
        {!loading && apiError && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-rose-500/20 bg-rose-500/5 p-6 text-center text-sm dark:bg-rose-950/20"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-stone-900 dark:text-[#EDE8DF]">
              Order Lookup Notice
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-stone-600 dark:text-[#A69587]">
              {apiError}
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={handleSearch}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline dark:text-[#C4956A]"
              >
                <RefreshCw className="h-3 w-3" /> Try searching again
              </button>
            </div>
          </motion.div>
        )}

        {/* Successful Order Details */}
        {!loading && order && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Order Card Header */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1A130E] sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-stone-100 pb-6 dark:border-white/5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                    Order Confirmation
                  </span>
                  <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-[#EDE8DF]">
                    {order.orderNumber}
                  </h2>
                  <p className="mt-1 text-xs text-stone-500 dark:text-[#A69587]">
                    Placed on{" "}
                    {new Date(order.createdAt).toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start rounded-2xl border border-amber-900/10 bg-stone-50 px-4 py-2.5 dark:border-white/5 dark:bg-white/5">
                  <Armchair className="h-4 w-4 text-amber-700 dark:text-[#C4956A]" />
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                      Dining Option
                    </span>
                    <span className="text-xs font-bold text-stone-800 dark:text-[#EDE8DF]">
                      {order.tableNumber || "Takeaway"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Timeline */}
              <div className="pt-8">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500 mb-6">
                  Fulfillment Status
                </h3>

                {isTerminalNegative ? (
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-700 dark:text-rose-400 flex items-center gap-3">
                    {status === "returned" ? (
                      <RotateCcw className="h-6 w-6 shrink-0" />
                    ) : (
                      <XCircle className="h-6 w-6 shrink-0" />
                    )}
                    <div>
                      <p className="font-bold capitalize text-sm">Order {status}</p>
                      <p className="text-xs opacity-80">
                        {status === "cancelled"
                          ? "This reservation / ticket was cancelled."
                          : status === "returned"
                          ? "This order was processed for item return."
                          : "This ticket could not be fulfilled by kitchen."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const isDone = currentStep >= idx;
                      const isCurrent = currentStep === idx;
                      return (
                        <div
                          key={step.key}
                          className={`relative rounded-2xl border p-4 transition-all ${
                            isCurrent
                              ? "border-amber-700 bg-amber-500/5 shadow-sm dark:border-[#C4956A] dark:bg-[#C4956A]/10"
                              : isDone
                              ? "border-emerald-600/30 bg-emerald-500/5 dark:border-emerald-500/20 dark:bg-emerald-500/5"
                              : "border-stone-200 bg-stone-50 opacity-60 dark:border-white/5 dark:bg-white/[0.02]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Clock className="h-5 w-5 text-stone-400 dark:text-stone-500" />
                            )}
                            <h4 className="font-bold text-xs sm:text-sm text-stone-900 dark:text-[#EDE8DF]">
                              {step.label}
                            </h4>
                          </div>
                          <p className="mt-1.5 text-[11px] text-stone-500 dark:text-[#A69587]">
                            {step.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Order Items Breakdown */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1A130E] sm:p-8">
              <div className="flex items-center gap-2 mb-4">
                <Receipt className="h-5 w-5 text-amber-700 dark:text-[#C4956A]" />
                <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#EDE8DF]">
                  Artisan Items Ordered
                </h3>
              </div>

              <div className="divide-y divide-stone-100 dark:divide-white/5">
                {(order.items || []).map((item, index) => (
                  <div key={index} className="flex items-center justify-between gap-3 py-3.5 text-xs sm:text-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-stone-100 font-bold text-stone-600 dark:bg-white/5 dark:text-[#EDE8DF]">
                        {item.quantity}×
                      </span>
                      <span className="font-semibold text-stone-800 dark:text-[#EDE8DF]">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-medium text-stone-600 dark:text-[#A69587]">
                      Rs {item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total Summary */}
              <div className="mt-6 flex items-center justify-between border-t-2 border-stone-200 pt-4 dark:border-white/10">
                <span className="font-display text-base font-bold text-stone-900 dark:text-[#EDE8DF]">
                  Total Amount
                </span>
                <span className="font-display text-xl font-bold text-amber-800 dark:text-[#C4956A]">
                  Rs {order.totalAmount}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </section>
    </article>
  );
}
