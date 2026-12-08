import { useState } from "react";
import { motion } from "motion/react";
import { Send, CheckCircle2, AlertCircle, User, Mail, Phone } from "lucide-react";
import Button from "../components/ui/Button";
import Select from "../components/ui/Select";
import FloatingInput from "../components/ui/FloatingInput";
import SectionHeading from "../components/ui/SectionHeading";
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
    description:
      "Share your experience, feedback, or report an issue with the ChaiBean management team.",
  });

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    category: "General Feedback",
    relatedOrderId: "",
    message: "",
    _gotcha: "",
  });

  const [clientErrors, setClientErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState(null);
  const [apiError, setApiError] = useState("");

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (clientErrors[field]) setClientErrors((prev) => ({ ...prev, [field]: "" }));
    if (apiError) setApiError("");
  }

  function validate() {
    const errs = {};
    const name = formData.customerName.trim();
    const msg = formData.message.trim();
    if (!name || name.length < 2) errs.customerName = "Please provide your name (at least 2 letters).";
    if (!msg || msg.length < 5) errs.message = "Please write a message with at least 5 characters.";
    else if (msg.length > 1000) errs.message = "Message exceeds 1000 characters.";
    if (
      formData.customerEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.customerEmail.trim())
    ) {
      errs.customerEmail = "Please enter a valid email address.";
    }
    if (
      formData.customerPhone &&
      !/^[0-9+\-\s()]{7,20}$/.test(formData.customerPhone.trim())
    ) {
      errs.customerPhone = `Please enter a valid phone number (e.g. ${CAFE_CONFIG.phone}).`;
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
      setSubmissionSuccess({
        reportNumber: data?.report?.reportNumber || data?.report?.reportId || "CB-REP",
        message:
          data?.message ||
          "Thank you for sharing your experience. Our management team will review your note shortly.",
      });
    } catch (err) {
      setApiError(
        err.message || "Unable to reach the café server. Please check your connection."
      );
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
    <div className="w-full pb-24 pt-28 sm:pt-36">
      <div className="mx-auto max-w-2xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Guestbook & Support"
          title="Share your"
          italicWord="note."
          subtitle="Tell us what you loved at Lane 42 or how we can make your next cup better."
          align="center"
        />

        {submissionSuccess ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 rounded-[28px] border border-border-soft bg-surface p-8 text-center shadow-[var(--shadow-md)]"
          >
            <CheckCircle2 className="mx-auto h-12 w-12 text-cardamom" />
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-brand">
              Received · {submissionSuccess.reportNumber}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
              Thank you for writing to us
            </h2>
            <p className="mt-2 text-sm text-ink-muted">{submissionSuccess.message}</p>
            <Button onClick={handleReset} variant="outline" className="mt-6">
              Send Another Note
            </Button>
          </motion.div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-5 rounded-[28px] border border-border-soft bg-surface p-6 shadow-[var(--shadow-md)] sm:p-8"
          >
            <input
              type="text"
              name="_gotcha"
              value={formData._gotcha}
              onChange={(e) => handleChange("_gotcha", e.target.value)}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
            />

            <FloatingInput
              label="Your Name"
              icon={User}
              value={formData.customerName}
              onChange={(e) => handleChange("customerName", e.target.value)}
              error={clientErrors.customerName}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FloatingInput
                label="Email (optional)"
                icon={Mail}
                type="email"
                value={formData.customerEmail}
                onChange={(e) => handleChange("customerEmail", e.target.value)}
                error={clientErrors.customerEmail}
              />
              <FloatingInput
                label="Phone (optional)"
                icon={Phone}
                type="tel"
                value={formData.customerPhone}
                onChange={(e) => handleChange("customerPhone", e.target.value)}
                error={clientErrors.customerPhone}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  Topic
                </label>
                <Select
                  value={formData.category}
                  onChange={(e) => handleChange("category", e.target.value)}
                >
                  {REPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <FloatingInput
                label="Order / Booking Ref (optional)"
                value={formData.relatedOrderId}
                onChange={(e) => handleChange("relatedOrderId", e.target.value)}
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs text-ink-muted">
                <span>Your Message</span>
                <span>{formData.message.length}/1000</span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={formData.message}
                onChange={(e) => handleChange("message", e.target.value)}
                placeholder="Share your thoughts with our roastery team..."
                className="field"
              />
              {clientErrors.message && (
                <p className="mt-1.5 text-xs font-semibold text-danger">
                  {clientErrors.message}
                </p>
              )}
            </div>

            {apiError && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-danger">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {apiError}
              </p>
            )}

            <Button
              type="submit"
              size="lg"
              isLoading={submitting}
              className="w-full"
              rightIcon={<Send className="h-4 w-4" />}
            >
              Send Feedback
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
