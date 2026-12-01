import { useState } from "react";
import { resolveMediaUrl } from "../../lib/mediaUrl";

const SIZE_MAP = {
  sm: "h-9 w-9 text-xs",       // 36px (header)
  md: "h-10 w-10 text-xs",     // 40px (sidebar)
  lg: "h-24 w-24 text-2xl",    // 96px (profile modal)
};

function getInitials(name = "Cafe Owner") {
  const parts = String(name || "Cafe Owner")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function OwnerAvatar({
  name = "Cafe Owner",
  avatarUrl = "",
  size = "md",
  className = "",
  showPresence = false,
}) {
  const [failedUrl, setFailedUrl] = useState("");
  const resolved = resolveMediaUrl(avatarUrl);
  const showImage = Boolean(resolved && resolved !== failedUrl);
  const sizeClasses = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <div
      className={`relative shrink-0 aspect-square overflow-hidden rounded-full border-2 border-amber-700/35 dark:border-[#c4956a]/40 bg-linear-to-br from-[#4a2616] to-[#261309] text-amber-50 font-bold shadow-sm select-none ${sizeClasses} ${className}`}
    >
      {showImage ? (
        <img
          src={resolved}
          alt={name || "Owner avatar"}
          onError={() => setFailedUrl(resolved)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center tracking-wide">
          {getInitials(name)}
        </div>
      )}
      {showPresence && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#16100b]"
        />
      )}
    </div>
  );
}
