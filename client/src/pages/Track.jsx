import { useState, useCallback } from "react";
import { motion } from "motion/react";
import { Search, AlertCircle, Armchair, Receipt, ArrowRight, RefreshCw } from "lucide-react";
import Button from "../components/ui/Button";
import SectionHeading from "../components/ui/SectionHeading";
import FloatingInput from "../components/ui/FloatingInput";
import StatusTimeline from "../components/ui/StatusTimeline";
import { apiRequest } from "../lib/apiClient";
import { usePageMeta } from "../lib/usePageMeta";
import { useOrderPolling } from "../lib/useOrderPolling";

const ORDER_PATTERN = /^CB-\d{4}-\d{6}$/;

export default function Track() {
  usePageMeta({
    title: "Track Order — ChaiBean",
    description:
      "Track your ChaiBean order status in real time with your order number and contact verification.",
  });

  const [orderNumberInput, setOrderNumberInput] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [clientError, setClientError] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [apiError, setApiError] = useState("");
  const [activeQuery, setActiveQuery] = useState(null);

  const pollOrder = useCallback(async () => {
    if (!activeQuery) return;
    const { cleanNum, query } = activeQuery;
    const { data } = await apiRequest(`/api/orders/${encodeURIComponent(cleanNum)}?${query}`);
    if (data) setOrder(data);
  }, [activeQuery]);

  const { lastUpdated, markUpdated, isPolling } = useOrderPolling({
    enabled: Boolean(order && activeQuery),
    status: order?.status,
    onPoll: pollOrder,
    intervalMs: 10000,
  });

  function validateInput(val, contact) {
    const trimmed = val.trim().toUpperCase();
    if (!trimmed) return "Please enter your order number.";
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
    const query = params.toString();

    try {
      const { data } = await apiRequest(`/api/orders/${encodeURIComponent(cleanNum)}?${query}`);
      setOrder(data);
      setActiveQuery({ cleanNum, query });
      markUpdated();
    } catch (errObj) {
      setOrder(null);
      setActiveQuery(null);
      setApiError(
        errObj.status === 404
          ? "We could not find this order. Please verify the order number and contact details."
          : errObj.message || "Unable to reach the café server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full pb-24 pt-28 sm:pt-36">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <div className="rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)] sm:p-10">
          <SectionHeading
            eyebrow="Live Order Concierge"
            title="Track your"
            italicWord="order."
            subtitle="Check the real-time preparation status of your espresso, slow-steeped chai, and hearth treats."
            align="center"
          />

          <form onSubmit={handleSearch} className="mt-8 space-y-4">
            <div className="grid gap-3 sm:grid-cols-12">
              <FloatingInput
                id="track-order-number"
                label="Order Number (CB-2026-######)"
                icon={Search}
                value={orderNumberInput}
                onChange={(e) => {
                  setOrderNumberInput(e.target.value.toUpperCase());
                  if (clientError) setClientError("");
                }}
                className="sm:col-span-6"
              />
              <FloatingInput
                id="track-contact"
                label="Phone or Email"
                value={contactInput}
                onChange={(e) => {
                  setContactInput(e.target.value);
                  if (clientError) setClientError("");
                }}
                className="sm:col-span-6"
              />
            </div>

            {clientError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs font-semibold text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {clientError}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              isLoading={loading}
              className="w-full"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Track Order
            </Button>
          </form>
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-12 flex flex-col items-center justify-center py-8 text-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-border-mid border-t-brand" />
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-ink-muted">
              Locating ticket on café line...
            </p>
          </div>
        )}

        {/* API Error */}
        {!loading && apiError && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-[24px] border border-danger/25 bg-danger/5 p-6 text-center"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-danger" />
            <p className="mt-2.5 text-sm font-semibold text-ink">{apiError}</p>
            <button
              type="button"
              onClick={handleSearch}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </button>
          </motion.div>
        )}

        {/* Order Result */}
        {!loading && order && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)] sm:p-8"
          >
            <div className="flex flex-col justify-between gap-4 border-b border-border-soft pb-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                  Order Confirmation
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-ink">
                  {order.orderNumber}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Placed on{" "}
                  {new Date(order.createdAt).toLocaleDateString([], {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-ink">
                  <Armchair className="h-3.5 w-3.5 text-brand" />
                  {order.orderType || "Takeaway"}
                </span>
                {lastUpdated && (
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    {isPolling ? "Refreshing…" : `Updated ${lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                  </p>
                )}
              </div>
            </div>

            <div className="py-6">
              <StatusTimeline status={order.status} />
            </div>

            {Array.isArray(order.items) && order.items.length > 0 && (
              <div className="border-t border-border-soft pt-5">
                <p className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">
                  <Receipt className="h-3.5 w-3.5 text-brand" /> Items
                </p>
                <div className="space-y-2 text-sm">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-ink">
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span className="font-semibold">Rs {Number(it.price) * Number(it.quantity)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-border-soft pt-3 font-display text-lg font-semibold text-ink">
                    <span>Total</span>
                    <span className="text-brand">Rs {Number(order.totalAmount || 0)}</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
