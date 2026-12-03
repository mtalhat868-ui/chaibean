import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, Upload, Camera, Check, AlertCircle, User, Briefcase, Mail, Key, ShieldCheck } from "lucide-react";
import { updateAdminProfile, uploadAdminImage } from "./api";
import OwnerAvatar from "../components/ui/OwnerAvatar";

function cropImageToSquareFile(file, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = Math.floor((img.naturalWidth - minSide) / 2);
        const sy = Math.floor((img.naturalHeight - minSide) / 2);

        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const targetMime = file.type === "image/png" ? "image/png" : "image/webp";
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) return reject(new Error("Could not crop image."));
            const ext = targetMime === "image/png" ? "png" : "webp";
            resolve(new File([blob], `avatar.${ext}`, { type: targetMime }));
          },
          targetMime,
          0.9
        );
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not load selected image."));
    };
    img.src = objectUrl;
  });
}

export default function OwnerProfileModal({
  isOpen,
  onClose,
  currentProfile,
  onProfileUpdated,
  onOpenChangePassword,
  isDark = true,
}) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [ownerName, setOwnerName] = useState(currentProfile?.ownerName || "Cafe Owner");
  const [designation, setDesignation] = useState(currentProfile?.designation || "Owner & Master Roaster");
  const [email, setEmail] = useState(currentProfile?.email || "");
  const [avatarPreview, setAvatarPreview] = useState(currentProfile?.avatarUrl || "");
  const [pendingAvatarFile, setPendingAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: '' }

  if (!isOpen) return null;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatusMessage(null);

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setStatusMessage({
        type: "error",
        text: "Please choose a valid photo file (PNG, JPEG, or WebP). SVG is disallowed for security.",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setStatusMessage({
        type: "error",
        text: "Selected photo is larger than 2MB. Please select a smaller photo.",
      });
      return;
    }

    try {
      const croppedFile = await cropImageToSquareFile(file, 256);
      const previewUrl = URL.createObjectURL(croppedFile);
      setPendingAvatarFile(croppedFile);
      setAvatarPreview(previewUrl);
    } catch {
      setStatusMessage({ type: "error", text: "Could not process image file." });
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setStatusMessage(null);

    if (!ownerName.trim()) {
      setStatusMessage({ type: "error", text: "Owner name cannot be empty." });
      return;
    }

    setSaving(true);
    try {
      let finalAvatarUrl = avatarPreview;
      if (pendingAvatarFile) {
        const uploaded = await uploadAdminImage(pendingAvatarFile, "avatars");
        finalAvatarUrl = uploaded.url;
      }

      const res = await updateAdminProfile({
        ownerName: ownerName.trim(),
        designation: designation.trim(),
        email: email.trim(),
        avatarUrl: finalAvatarUrl,
      });

      setPendingAvatarFile(null);
      setStatusMessage({ type: "success", text: "Owner profile and photo saved successfully." });
      if (onProfileUpdated && res?.profile) {
        onProfileUpdated(res.profile);
      }
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setStatusMessage({ type: "error", text: err.message || "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  }

  function handleRemoveAvatar() {
    setAvatarPreview("");
    setPendingAvatarFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25 }}
          className={`relative z-10 w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl border p-5 sm:p-8 shadow-2xl backdrop-blur-xl ${
            isDark
              ? "border-amber-500/20 bg-[#16100b]/95 text-[#ede8df]"
              : "border-amber-900/15 bg-white/95 text-stone-900"
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-black/5 dark:border-white/10">
            <div>
              <h2 className="font-display text-xl font-bold">Owner Profile &amp; Info</h2>
              <p className="text-xs opacity-60">Manage your administrative identity and profile picture</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            {/* Profile Picture Uploader */}
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="relative group shrink-0">
                <OwnerAvatar name={ownerName} avatarUrl={avatarPreview} size="lg" />

                {/* Camera Overlay Icon */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-amber-700 dark:bg-[#c4956a] text-white dark:text-[#140b06] shadow-lg hover:bg-amber-800 transition"
                  aria-label="Upload profile picture"
                  title="Upload profile picture"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 text-center sm:text-left space-y-2">
                <p className="text-xs font-semibold">Owner Profile Picture</p>
                <p className="text-xs opacity-65 leading-relaxed">
                  Upload a photo (JPEG, PNG, WebP, max 2MB). Automatically center-cropped to a crisp 1:1 square preview before saving.
                </p>

                <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-900/20 dark:border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:bg-amber-500/20 transition"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Photo</span>
                  </button>

                  {avatarPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="rounded-xl px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10 transition"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {/* Status Alert */}
            {statusMessage && (
              <div
                className={`flex items-center gap-2 rounded-2xl p-3 text-xs font-medium ${
                  statusMessage.type === "success"
                    ? "border border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border border-red-500/30 bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                }`}
              >
                {statusMessage.type === "success" ? (
                  <Check className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            {/* Owner Details Fields */}
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Owner's full name"
                    className={`w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs font-medium outline-none transition ${
                      isDark
                        ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                        : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">
                  Designation / Role
                </label>
                <div className="relative">
                  <Briefcase className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Owner & Master Roaster"
                    className={`w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs font-medium outline-none transition ${
                      isDark
                        ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                        : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1">
                  Administrative Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 opacity-50" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. owner@chaibean.com"
                    className={`w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs font-medium outline-none transition ${
                      isDark
                        ? "border border-white/10 bg-[#0f0b08]/80 text-[#fcf9f5] focus:border-amber-500"
                        : "border border-stone-300 bg-white text-stone-900 focus:border-amber-700"
                    }`}
                  />
                </div>
              </div>

              {/* Change Username & Password Trigger Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate("/admin/security");
                  }}
                  className={`w-full flex items-center justify-between rounded-2xl p-3 border text-xs font-semibold transition ${
                    isDark
                      ? "border-white/10 bg-white/5 hover:bg-white/10 text-[#ede8df]"
                      : "border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-[#c4956a]" />
                    <span>Change Login Username</span>
                  </div>
                  <span className="text-[11px] opacity-60">Security Settings &rarr;</span>
                </button>

                {onOpenChangePassword && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChangePassword();
                    }}
                    className={`w-full flex items-center justify-between rounded-2xl p-3 border text-xs font-semibold transition ${
                      isDark
                        ? "border-white/10 bg-white/5 hover:bg-white/10 text-[#ede8df]"
                        : "border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Key className="h-4 w-4 text-amber-600 dark:text-[#c4956a]" />
                      <span>Change Admin Password</span>
                    </div>
                    <span className="text-[11px] opacity-60">Update key &rarr;</span>
                  </button>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-black/5 dark:border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl px-4 py-2.5 text-xs font-semibold opacity-70 hover:opacity-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-linear-to-r from-amber-700 to-amber-900 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition"
              >
                {saving ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Saving Profile…</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Save Changes</span>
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
