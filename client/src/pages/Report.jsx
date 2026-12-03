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
    <article className="min-h-screen bg-[#FAF7F2] text-stone-900 transition-colors duration-300 dark:bg-[#0D0906] dark:text-[#EDE8DF]">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-amber-900/10 px-4 pt-32 pb-16 sm:px-8 sm:pt-36 sm:pb-20 dark:border-white/5">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/20 bg-amber-700/5 px-3.5 py-1 text-xs font-semibold tracking-wider text-amber-800 uppercase dark:border-[#C4956A]/30 dark:bg-[#C4956A]/10 dark:text-[#C4956A]">
            <HeartHandshake className="h-3.5 w-3.5" /> Patron Care & Feedback
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl text-stone-900 dark:text-[#EDE8DF]">
            Feedback & Inquiries
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base dark:text-[#A69587]">
            Your reflections shape our craft. Whether praising an exceptional roast pull or notifying our team of an issue, we review every note personally.
          </p>
        </div>
      </section>

      {/* Main Content Form */}
      <section className="mx-auto max-w-2xl px-6 py-12 sm:px-8">
        <AnimatePresence mode="wait">
          {submissionSuccess ? (
            <motion.div
              key="success-card"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center dark:bg-emerald-950/20 sm:p-12"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-stone-900 dark:text-[#EDE8DF]">
                Report Received with Gratitude
              </h2>
              <div className="mx-auto mt-4 inline-block rounded-2xl border border-emerald-600/30 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-emerald-700 shadow-sm dark:bg-[#1A130E] dark:text-emerald-400">
                Reference ID: {submissionSuccess.reportNumber}
              </div>
              <p className="mt-4 text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-[#A69587]">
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
              className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1A130E] sm:p-8 space-y-6"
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
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5">
                  Your Full Name <span className="text-amber-700 dark:text-[#C4956A]">*</span>
                </label>
                <input
                  type="text"
                  value={formData.customerName}
                  onChange={(e) => handleChange("customerName", e.target.value)}
                  placeholder="e.g. Ayesha Malik"
                  className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 dark:bg-[#0D0906] ${
                    clientErrors.customerName
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-stone-200 focus:border-amber-700 focus:ring-amber-700/20 dark:border-white/10 dark:focus:border-[#C4956A]"
                  }`}
                />
                {clientErrors.customerName && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                    {clientErrors.customerName}
                  </p>
                )}
              </div>

              {/* Email & Phone Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5">
                    Email Address <span className="text-stone-400 normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={formData.customerEmail}
                    onChange={(e) => handleChange("customerEmail", e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 dark:bg-[#0D0906] ${
                      clientErrors.customerEmail
                        ? "border-rose-500 focus:ring-rose-500/20"
                        : "border-stone-200 focus:border-amber-700 focus:ring-amber-700/20 dark:border-white/10 dark:focus:border-[#C4956A]"
                    }`}
                  />
                  {clientErrors.customerEmail && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {clientErrors.customerEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5">
                    Phone Number <span className="text-stone-400 normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.customerPhone}
                    onChange={(e) => handleChange("customerPhone", e.target.value)}
                    placeholder={CAFE_CONFIG.phone}
                    className={`w-full rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 dark:bg-[#0D0906] ${
                      clientErrors.customerPhone
                        ? "border-rose-500 focus:ring-rose-500/20"
                        : "border-stone-200 focus:border-amber-700 focus:ring-amber-700/20 dark:border-white/10 dark:focus:border-[#C4956A]"
                    }`}
                  />
                  {clientErrors.customerPhone && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                      {clientErrors.customerPhone}
                    </p>
                  )}
                </div>
              </div>

              {/* Category & Order ID Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5">
                    Topic Category <span className="text-amber-700 dark:text-[#C4956A]">*</span>
                  </label>
                  <Select
                    value={formData.category}
                    onChange={(val) => handleChange("category", val)}
                    aria-label="Topic Category"
                    options={REPORT_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1.5">
                    Related Order ID <span className="text-stone-400 normal-case font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.relatedOrderId}
                    onChange={(e) => handleChange("relatedOrderId", e.target.value.toUpperCase())}
                    placeholder="e.g. CB-2026-101"
                    className="w-full rounded-2xl border border-stone-200 px-4 py-3 text-sm font-semibold uppercase placeholder:normal-case placeholder:font-normal focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/20 dark:border-white/10 dark:bg-[#0D0906] dark:focus:border-[#C4956A]"
                  />
                </div>
              </div>

              {/* Message field with Character Count */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
                    Your Message / Reflection <span className="text-amber-700 dark:text-[#C4956A]">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-semibold ${
                      formData.message.length > 950
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-stone-400 dark:text-stone-500"
                    }`}
                  >
                    {formData.message.length} / 1000
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={formData.message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  placeholder="Share details about your visit, drinks, or service experience…"
                  maxLength={1000}
                  className={`w-full rounded-2xl border p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 dark:bg-[#0D0906] ${
                    clientErrors.message
                      ? "border-rose-500 focus:ring-rose-500/20"
                      : "border-stone-200 focus:border-amber-700 focus:ring-amber-700/20 dark:border-white/10 dark:focus:border-[#C4956A]"
                  }`}
                />
                {clientErrors.message && (
                  <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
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
                <p className="mt-3 text-center text-[11px] text-stone-400 dark:text-stone-500">
                  Protected with end-to-end audit logging & instant ticket routing.
                </p>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </section>
    </article>
  );
}
