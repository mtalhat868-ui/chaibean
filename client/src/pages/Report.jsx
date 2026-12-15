import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  HeartHandshake,
} from "lucide-react";
import Button from "../components/ui/Button";
import Select from "../components/ui/Select";
import Container from "../components/ui/Container";
import { apiRequest } from "../lib/apiClient";
import { usePageMeta } from "../lib/usePageMeta";
import { CAFE_CONFIG } from "../lib/cafeConfig";

const REPORT_CATEGORIES = [
  "Service Quality",
  "Food & Drink",
  "Table Reservation",
  "Billing",
  "Ambience",
  "General Feedback",
];

export default function Report() {
  usePageMeta({
    title: "Feedback & Support — ChaiBean",
    description: "Share your experience, feedback, or report an issue with the ChaiBean management team.",
  });
  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    category: "General Feedback",
    relatedOrderId: "",
    message: "",
    _gotcha: "", // Honeypot field
  });

  const [clientErrors, setClientErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(null); // { reportId, message }
  const [apiError, setApiError] = useState("");

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (clientErrors[field]) {
      setClientErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  }

  function validate() {
    const errs = {};
    const name = formData.customerName.trim();
    const msg = formData.message.trim();

    if (!name || name.length < 2) {
      errs.customerName = "Please provide your name (at least 2 letters).";
    }

    if (!msg || msg.length < 5) {
      errs.message = "Please write a message with at least 5 characters.";
    } else if (msg.length > 1000) {
      errs.message = "Message exceeds the 1000 character maximum.";
    }

    if (formData.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.customerEmail.trim())) {
      errs.customerEmail = "Please enter a valid email address.";
    }

    if (formData.customerPhone && !/^[0-9+\-\s()]{7,20}$/.test(formData.customerPhone.trim())) {
      errs.customerPhone = `Please enter a valid phone number (e.g. ${CAFE_CONFIG.phone}).`;
    }

    if (!REPORT_CATEGORIES.includes(formData.category)) {
      errs.category = "Please select a valid topic category.";
    }

    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError("");

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setClientErrors(errs);
      return;
    }

    setSubmitting(true);

    try {
      const { data } = await apiRequest("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const reportNum = data?.report?.reportNumber || data?.report?.reportId || "CB-REP";
      setSubmissionSuccess({
        reportNumber: reportNum,
        message: data?.message || "Thank you for sharing your experience. Our management team will review your report shortly.",
      });
    } catch (err) {
      setApiError(err.message || "Unable to reach the café server. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setFormData({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      category: "General Feedback",
      relatedOrderId: "",
      message: "",
      _gotcha: "",
    });
    setClientErrors({});
    setSubmissionSuccess(null);
    setApiError("");
  }

  return (
    <article className="min-h-screen bg-canvas text-ink transition-colors duration-300">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-border-soft pt-32 pb-16 sm:pt-36 sm:pb-24">
        <Container className="max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/5 px-3.5 py-1 text-xs font-semibold tracking-wider text-brand uppercase">
            <HeartHandshake className="h-3.5 w-3.5" /> Patron Care & Feedback
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl text-ink">
            Feedback & Inquiries
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-muted">
            Your reflections shape our craft. Whether praising an exceptional roast pull or notifying our team of an issue, we review every note personally.
          </p>
        </Container>
      </section>

      {/* Main Content Form */}
      <Container as="section" className="max-w-2xl py-16 sm:py-24">
        <AnimatePresence mode="wait">
          {submissionSuccess ? (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center dark:bg-emerald-950/20 sm:p-12"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-3xl font-bold text-ink">
                Report Received with Gratitude
              </h2>
              <div className="mx-auto mt-4 inline-block rounded-2xl border border-emerald-600/30 bg-card px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-700 shadow-sm dark:text-emerald-400">
                Reference ID: {submissionSuccess.reportNumber}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {submissionSuccess.message}
              </p>
              <div className="mt-8">
                <Button variant="secondary" size="md" onClick={handleReset}>
                  Submit Another Note
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="report-form"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border-soft bg-card p-6 shadow-sm sm:p-8 space-y-6"
            >
              {/* API Error Alert */}
              {apiError && (
                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-medium text-rose-700 dark:text-rose-400 flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{apiError}</span>
                </div>
              )}

              {/* Honeypot field (hidden from patrons, triggers silent bot trap) */}
              <div style={{ display: "none" }} aria-hidden="true">
                <label htmlFor="_gotcha">Leave this field blank</label>
                <input
                  id="_gotcha"
                  type="text"
                  name="_gotcha"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData._gotcha}
                  onChange={(e) => handleChange("_gotcha", e.target.value)}
                />
              </div>

              {/* Name field */}
              <div>
                <label htmlFor="report-name" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                  Your Full Name <span className="text-brand">*</span>
                </label>
                <input
                  id="report-name"
                  type="text"
                  value={formData.customerName}
                  onChange={(e) => handleChange("customerName", e.target.value)}
                  aria-invalid={Boolean(clientErrors.customerName)}
                  aria-describedby={clientErrors.customerName ? "report-name-error" : undefined}
                  autoComplete="name"
                  placeholder="e.g. Ayesha Malik"
                  className={`min-h-[48px] sm:min-h-[44px] w-full rounded-2xl border px-4 py-3 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 bg-card dark:bg-canvas ${
                    clientErrors.customerName
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-amber-900/20 dark:border-white/15 focus:border-brand focus:ring-brand/20"
                  }`}
                />
                {clientErrors.customerName && (
                  <p id="report-name-error" role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {clientErrors.customerName}
                  </p>
                )}
              </div>

              {/* Email & Phone Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="report-email" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                    Email Address <span className="text-ink-muted normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={formData.customerEmail}
                    onChange={(e) => handleChange("customerEmail", e.target.value)}
                    aria-invalid={Boolean(clientErrors.customerEmail)}
                    aria-describedby={clientErrors.customerEmail ? "report-email-error" : undefined}
                    placeholder="you@example.com"
                    className={`min-h-[48px] sm:min-h-[44px] w-full rounded-2xl border px-4 py-3 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 bg-card dark:bg-canvas ${
                      clientErrors.customerEmail
                        ? "border-rose-500 focus:ring-rose-500/20"
                        : "border-amber-900/20 dark:border-white/15 focus:border-brand focus:ring-brand/20"
                    }`}
                  />
                  {clientErrors.customerEmail && (
                    <p id="report-email-error" role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {clientErrors.customerEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="report-phone" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                    Phone Number <span className="text-ink-muted normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    id="report-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={formData.customerPhone}
                    onChange={(e) => handleChange("customerPhone", e.target.value)}
                    aria-invalid={Boolean(clientErrors.customerPhone)}
                    aria-describedby={clientErrors.customerPhone ? "report-phone-error" : undefined}
                    placeholder={CAFE_CONFIG.phone}
                    className={`min-h-[48px] sm:min-h-[44px] w-full rounded-2xl border px-4 py-3 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 bg-card dark:bg-canvas ${
                      clientErrors.customerPhone
                        ? "border-rose-500 focus:ring-rose-500/20"
                        : "border-amber-900/20 dark:border-white/15 focus:border-brand focus:ring-brand/20"
                    }`}
                  />
                  {clientErrors.customerPhone && (
                    <p id="report-phone-error" role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {clientErrors.customerPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Category & Order ID Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                    Topic Category <span className="text-brand">*</span>
                  </label>
                  <Select
                    value={formData.category}
                    onChange={(val) => handleChange("category", val)}
                    aria-label="Topic Category"
                    options={REPORT_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                  />
                </div>

                <div>
                  <label htmlFor="report-order-id" className="block text-xs font-bold uppercase tracking-wider text-ink mb-1.5">
                    Related Order ID <span className="text-ink-muted normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    id="report-order-id"
                    type="text"
                    value={formData.relatedOrderId}
                    onChange={(e) => handleChange("relatedOrderId", e.target.value.toUpperCase())}
                    placeholder="e.g. CB-2026-101"
                    className="min-h-[48px] sm:min-h-[44px] w-full rounded-2xl border border-amber-900/20 dark:border-white/15 bg-card px-4 py-3 text-base sm:text-sm font-semibold uppercase text-ink placeholder:normal-case placeholder:font-normal focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:bg-canvas"
                  />
                </div>
              </div>

              {/* Message field with Character Count */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="report-message" className="block text-xs font-bold uppercase tracking-wider text-ink">
                    Your Message / Reflection <span className="text-brand">*</span>
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      formData.message.length > 950
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-ink-muted"
                    }`}
                  >
                    {formData.message.length} / 1000
                  </span>
                </div>
                <textarea
                  id="report-message"
                  rows={5}
                  value={formData.message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  aria-invalid={Boolean(clientErrors.message)}
                  aria-describedby={clientErrors.message ? "report-message-error" : undefined}
                  placeholder="Share details about your visit, drinks, or service experience…"
                  maxLength={1000}
                  className={`w-full rounded-2xl border p-4 text-sm leading-relaxed text-ink focus:outline-none focus:ring-2 bg-card dark:bg-canvas ${
                    clientErrors.message
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-border-soft focus:border-brand focus:ring-brand/20"
                  }`}
                />
                {clientErrors.message && (
                  <p id="report-message-error" role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {clientErrors.message}
                  </p>
                )}
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  isLoading={submitting}
                  disabled={submitting}
                  className="w-full"
                  rightIcon={<Send className="h-4 w-4" />}
                >
                  {submitting ? "Transmitting..." : "Send Feedback"}
                </Button>
                <p className="mt-3 text-center text-xs text-ink-muted">
                  Protected with end-to-end audit logging & instant ticket routing.
                </p>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </Container>
    </article>
  );
}
