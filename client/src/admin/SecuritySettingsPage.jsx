import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  UserCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Lock,
  Activity,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  getAdminProfile,
  getSessionMeta,
  updateAdminUsername,
  changeAdminPassword,
  adminLogout,
  getLogs,
} from "./api";
import { showToast } from "../lib/toast";

function evaluatePasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "bg-stone-300 dark:bg-white/10" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 2) return { score, label: "Weak", color: "bg-rose-500" };
  if (score === 3) return { score, label: "Moderate", color: "bg-amber-500" };
  if (score === 4) return { score, label: "Strong", color: "bg-emerald-500" };
  return { score, label: "Very Strong", color: "bg-emerald-600" };
}

export default function SecuritySettingsPage() {
  const sessionMeta = getSessionMeta();
  const [currentUsername, setCurrentUsername] = useState(sessionMeta?.username || "");
  const [ownerName, setOwnerName] = useState(sessionMeta?.ownerName || "Cafe Owner");
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [detectedIp, setDetectedIp] = useState("");
  const [trustProxy, setTrustProxy] = useState(null);

  // Username update state
  const [newUsername, setNewUsername] = useState("");
  const [usernamePassword, setUsernamePassword] = useState("");
  const [showUsernamePwd, setShowUsernamePwd] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameFeedback, setUsernameFeedback] = useState(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    getAdminProfile()
      .then((data) => {
        if (!active || !data) return;
        setCurrentUsername(data.username || "");
        setNewUsername(data.username || "");
        setOwnerName(data.ownerName || "Cafe Owner");
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    getLogs(1)
      .then((res) => {
        if (!active || !res) return;
        if (res.detectedIp) setDetectedIp(res.detectedIp);
        if (res.trustProxy !== undefined) setTrustProxy(res.trustProxy);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const strength = evaluatePasswordStrength(newPassword);

  async function handleUsernameSubmit(e) {
    e.preventDefault();
    setUsernameFeedback(null);

    const trimmed = newUsername.trim();
    if (trimmed.length < 3 || trimmed.length > 32) {
      setUsernameFeedback({ type: "error", text: "Username must be between 3 and 32 characters." });
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
      setUsernameFeedback({
        type: "error",
        text: "Username may only contain letters, numbers, underscores, and hyphens.",
      });
      return;
    }
    if (trimmed === currentUsername) {
      setUsernameFeedback({ type: "error", text: "New username must be different from the current username." });
      return;
    }
    if (!usernamePassword) {
      setUsernameFeedback({ type: "error", text: "Please enter your current password to confirm." });
      return;
    }

    setSavingUsername(true);
    try {
      const res = await updateAdminUsername(usernamePassword, trimmed);
      setCurrentUsername(res.username || trimmed);
      setNewUsername(res.username || trimmed);
      setUsernamePassword("");
      setUsernameFeedback({
        type: "success",
        text: res.message || "Username updated successfully in MongoDB.",
      });
      showToast("Login username updated successfully.", "success");
    } catch (err) {
      setUsernameFeedback({
        type: "error",
        text: err.message || "Failed to update username.",
      });
    } finally {
      setSavingUsername(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword) {
      setPasswordFeedback({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 72) {
      setPasswordFeedback({ type: "error", text: "New password must be between 8 and 72 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: "error", text: "New password and confirmation do not match." });
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordFeedback({ type: "error", text: "New password must be different from your current password." });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changeAdminPassword({ currentPassword, newPassword });
      setPasswordFeedback({
        type: "success",
        text: res.message || "Password updated successfully. Redirecting to sign in...",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password changed. Please sign in with your new credentials.", "success");

      setTimeout(async () => {
        await adminLogout();
        window.location.href = "/admin/login";
      }, 1500);
    } catch (err) {
      setPasswordFeedback({
        type: "error",
        text: err.message || "Could not update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  const cardClass =
    "rounded-2xl border border-stone-200/80 dark:border-white/[0.08] bg-white dark:bg-[#16100b] p-6 shadow-sm transition-colors";
  const inputClass =
    "w-full rounded-xl border border-stone-200 dark:border-white/10 bg-stone-50 dark:bg-[#0e0906] px-3.5 py-2.5 text-sm text-stone-900 dark:text-[#f5f0e8] outline-none transition focus:border-amber-700 dark:focus:border-[#c4956a] focus:ring-2 focus:ring-amber-700/15 dark:focus:ring-[#c4956a]/15";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Database-Backed Security</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl dark:text-[#f5f0e8]">
            Security & Account Settings
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-[#9c8c7e]">
            Manage your MongoDB-backed owner login username, password credentials, and active session security.
          </p>
        </div>

        <Link
          to="/admin/logs"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#1a130d] px-4 py-2.5 text-xs font-semibold text-stone-700 dark:text-[#e6dcd1] shadow-xs transition hover:border-amber-700/40 dark:hover:border-[#c4956a]/40"
        >
          <Activity className="h-4 w-4 text-amber-700 dark:text-[#c4956a]" />
          <span>View Security Audit Logs</span>
          <ArrowRight className="h-3.5 w-3.5 opacity-60" />
        </Link>
      </div>

      {/* Security Summary Banner */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className={cardClass}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-[#8c7b6d]">
            Active Login Username
          </p>
          <p className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
            {loadingProfile ? "Loading..." : currentUsername || "—"}
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-[#8c7b6d]">
            Display Name: {ownerName}
          </p>
        </div>

        <div className={cardClass}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-[#8c7b6d]">
            Password Storage
          </p>
          <p className="mt-1.5 font-display text-xl font-bold text-emerald-700 dark:text-emerald-400">
            Bcrypt Hashed
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-[#8c7b6d]">
            Salted 10-round hash in MongoDB
          </p>
        </div>

        <div className={cardClass}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-[#8c7b6d]">
            Session Protection
          </p>
          <p className="mt-1.5 font-display text-xl font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
            HttpOnly · 30m TTL
          </p>
          <p className="mt-1 text-xs text-stone-500 dark:text-[#8c7b6d]">
            HMAC-SHA256 signed & rate-limited
          </p>
        </div>
      </div>

      {/* Two-Column Credential Forms */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Update Username Card */}
        <section className={cardClass}>
          <div className="flex items-center gap-3 border-b border-stone-200/70 dark:border-white/[0.06] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700/10 text-amber-800 dark:bg-[#c4956a]/15 dark:text-[#c4956a]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-[#f5f0e8]">
                Update Login Username
              </h2>
              <p className="text-xs text-stone-500 dark:text-[#8c7b6d]">
                Change the username used to sign in to the owner dashboard.
              </p>
            </div>
          </div>

          <form onSubmit={handleUsernameSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="sec-new-username"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-[#d6c9bc]"
              >
                New Username
              </label>
              <input
                id="sec-new-username"
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="e.g. chaibean_owner"
                autoComplete="username"
                className={inputClass}
              />
              <p className="mt-1 text-[11px] text-stone-400 dark:text-[#78685a]">
                3–32 characters. Letters, numbers, underscores, and hyphens only.
              </p>
            </div>

            <div>
              <label
                htmlFor="sec-username-pwd"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-[#d6c9bc]"
              >
                Current Password (Required to Confirm)
              </label>
              <div className="relative">
                <input
                  id="sec-username-pwd"
                  type={showUsernamePwd ? "text" : "password"}
                  value={usernamePassword}
                  onChange={(e) => setUsernamePassword(e.target.value)}
                  placeholder="Enter your current password"
                  autoComplete="current-password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowUsernamePwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showUsernamePwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {usernameFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  usernameFeedback.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                }`}
              >
                {usernameFeedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{usernameFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingUsername}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-900 disabled:opacity-60 dark:bg-[#c4956a] dark:text-[#140b06] dark:hover:bg-[#d2a57b]"
            >
              {savingUsername ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating Username...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Save New Username</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* 2. Change Password Card */}
        <section className={cardClass}>
          <div className="flex items-center gap-3 border-b border-stone-200/70 dark:border-white/[0.06] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-700/10 text-amber-800 dark:bg-[#c4956a]/15 dark:text-[#c4956a]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-stone-900 dark:text-[#f5f0e8]">
                Change Owner Password
              </h2>
              <p className="text-xs text-stone-500 dark:text-[#8c7b6d]">
                Verify your current password and set a strong new passphrase.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="sec-curr-pwd"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-[#d6c9bc]"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="sec-curr-pwd"
                  type={showCurrentPwd ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoComplete="current-password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="sec-new-pwd"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-[#d6c9bc]"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="sec-new-pwd"
                  type={showNewPwd ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${strength.color}`}
                      style={{ width: `${Math.min(100, (strength.score / 5) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-stone-500 dark:text-[#9c8c7e]">
                    Strength: <span className="font-bold">{strength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="sec-confirm-pwd"
                className="mb-1.5 block text-xs font-semibold text-stone-700 dark:text-[#d6c9bc]"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="sec-confirm-pwd"
                  type={showConfirmPwd ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {passwordFeedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  passwordFeedback.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
                }`}
              >
                {passwordFeedback.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{passwordFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-900 disabled:opacity-60 dark:bg-[#c4956a] dark:text-[#140b06] dark:hover:bg-[#d2a57b]"
            >
              {savingPassword ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>Update Password & Re-authenticate</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>

      {/* Detected Client IP & Proxy Diagnostics (H1) */}
      <section className="rounded-3xl border border-stone-200/80 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#1b120c]/75">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-[#f5efe6]">
              Connection &amp; Proxy Verification
            </h2>
            <p className="text-xs text-stone-500 dark:text-[#9c8c7e]">
              Verify after deploy that your real client IP is detected (not Vercel&apos;s proxy IP). If wrong, adjust <code>TRUST_PROXY</code>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <span className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-mono font-semibold text-stone-800 dark:border-white/10 dark:bg-white/5 dark:text-[#f5efe6] break-all">
              Detected IP: {detectedIp || "Loading..."}
            </span>
            {trustProxy !== null && (
              <span className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-mono text-stone-600 dark:border-white/10 dark:bg-white/5 dark:text-[#c7b8a8]">
                TRUST_PROXY={String(trustProxy)}
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
