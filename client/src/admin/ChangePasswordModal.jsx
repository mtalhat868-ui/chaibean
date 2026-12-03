import { useState, useId } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Key,
  Lock,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { changeAdminPassword, clearToken } from "./api";
import { showToast } from "../lib/toast";

export default function ChangePasswordModal({
  isOpen,
  onClose,
  isDark = true,
}) {
  const navigate = useNavigate();
  const currentPasswordId = useId();
  const newPasswordId = useId();
  const confirmPasswordId = useId();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  // Real-time password strength evaluation
  const hasMinLength = newPassword.length >= 8 && newPassword.length <= 72;
  const hasMixedCase = /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword);
  const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
  const isDifferent = Boolean(newPassword && currentPassword && newPassword !== currentPassword);
  const passwordsMatch = Boolean(newPassword && confirmPassword && newPassword === confirmPassword);

  let strengthScore = 0;
  if (hasMinLength) strengthScore += 1;
  if (hasMixedCase) strengthScore += 1;
  if (hasNumberOrSymbol) strengthScore += 1;
  if (isDifferent) strengthScore += 1;

  function resetForm() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
    setErrorMsg("");
  }

  function handleClose() {
    if (saving) return;
    resetForm();
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!currentPassword) {
      setErrorMsg("Please enter your current administrator password.");
      return;
    }

    if (!newPassword) {
      setErrorMsg("Please enter a new password.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setErrorMsg("New password must be between 8 and 72 characters long.");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg("New password must be different from your current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.");
      return;
    }

    setSaving(true);

    try {
      await changeAdminPassword({
        currentPassword,
        newPassword,
      });

      showToast("Password updated successfully. Please sign in with your new password.", "success");
      clearToken();
      handleClose();

      navigate("/admin/login?message=" + encodeURIComponent("Password changed. Please sign in with your new password."), {
        replace: true,
        state: { message: "Password changed. Please sign in with your new password." },
      });
    } catch (err) {
      if (err.status === 400) {
        setErrorMsg(err.message || "Invalid password format. Ensure it meets the 8-72 character requirements.");
      } else if (err.status === 401) {
        const remaining = err.attemptsRemaining !== undefined ? ` (${err.attemptsRemaining} attempts left)` : "";
        setErrorMsg((err.message || "Current password is incorrect.") + remaining);
      } else if (err.status === 429) {
        setErrorMsg(err.message || "Maximum password attempts exceeded. Access temporarily locked for 15 minutes.");
      } else if (err.status === 503) {
        setErrorMsg("Database connection unavailable. Password cannot be updated right now.");
      } else {
        setErrorMsg(err.message || "Failed to change admin password. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className={`relative w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl border shadow-2xl p-5 sm:p-7 z-10 ${
            isDark
              ? "border-white/10 bg-[#16100b] text-[#ede8df]"
              : "border-stone-200 bg-white text-stone-900"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-[#c4956a]/15 dark:text-[#c4956a]">
                <Key className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base leading-tight">
                  Change Admin Password
                </h3>
                <p className="text-xs opacity-60">
                  Update your authentication key securely
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="rounded-xl p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition"
              aria-label="Close dialog"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Inline Error Notice */}
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 dark:text-rose-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </motion.div>
            )}

            {/* Current Password Field */}
            <div>
              <label
                htmlFor={currentPasswordId}
                className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                <input
                  id={currentPasswordId}
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  disabled={saving}
                  className={`w-full rounded-2xl py-2.5 pl-10 pr-10 text-xs font-medium outline-none transition ${
                    isDark
                      ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                      : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-90 transition p-1"
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* New Password Field */}
            <div>
              <label
                htmlFor={newPasswordId}
                className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                <input
                  id={newPasswordId}
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters (max 72)"
                  autoComplete="new-password"
                  disabled={saving}
                  className={`w-full rounded-2xl py-2.5 pl-10 pr-10 text-xs font-medium outline-none transition ${
                    isDark
                      ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                      : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((prev) => !prev)}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-90 transition p-1"
                  aria-label={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password Strength Indicator & Live Hints */}
              {newPassword && (
                <div className="mt-2 space-y-1.5 rounded-xl border border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 p-2.5 text-[11px]">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="opacity-75">Password Strength:</span>
                    <span
                      className={
                        strengthScore >= 3
                          ? "text-emerald-500"
                          : strengthScore === 2
                          ? "text-amber-500"
                          : "text-rose-500"
                      }
                    >
                      {strengthScore >= 3 ? "Strong" : strengthScore === 2 ? "Moderate" : "Weak"}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        strengthScore >= 3
                          ? "w-full bg-emerald-500"
                          : strengthScore === 2
                          ? "w-2/3 bg-amber-500"
                          : "w-1/3 bg-rose-500"
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 opacity-80">
                    <span className={`inline-flex items-center gap-1 ${hasMinLength ? "text-emerald-500" : ""}`}>
                      <CheckCircle2 className="h-3 w-3" /> 8–72 characters
                    </span>
                    <span className={`inline-flex items-center gap-1 ${isDifferent ? "text-emerald-500" : ""}`}>
                      <CheckCircle2 className="h-3 w-3" /> Different from current
                    </span>
                    <span className={`inline-flex items-center gap-1 ${hasMixedCase ? "text-emerald-500" : ""}`}>
                      <CheckCircle2 className="h-3 w-3" /> Upper & lowercase
                    </span>
                    <span className={`inline-flex items-center gap-1 ${hasNumberOrSymbol ? "text-emerald-500" : ""}`}>
                      <CheckCircle2 className="h-3 w-3" /> Number or symbol
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm New Password Field */}
            <div>
              <label
                htmlFor={confirmPasswordId}
                className="block text-xs font-semibold uppercase tracking-wider opacity-75 mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                <input
                  id={confirmPasswordId}
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type new password"
                  autoComplete="new-password"
                  disabled={saving}
                  className={`w-full rounded-2xl py-2.5 pl-10 pr-10 text-xs font-medium outline-none transition ${
                    isDark
                      ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                      : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-50 hover:opacity-90 transition p-1"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {confirmPassword && (
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    passwordsMatch ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {passwordsMatch ? "✓ Passwords match" : "✕ Passwords do not match"}
                </p>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-black/5 dark:border-white/10">
              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                className="rounded-2xl px-4 py-2.5 text-xs font-semibold opacity-70 hover:opacity-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !currentPassword || !newPassword || !confirmPassword || !passwordsMatch}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-amber-700 to-amber-900 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition"
              >
                {saving ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Updating Password…</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Update Password</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
