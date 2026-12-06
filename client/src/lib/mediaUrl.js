const RAW_API_BASE = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

/**
 * Resolves API endpoint paths against VITE_API_URL when configured,
 * or relative to the current origin (same-origin Vite proxy / Vercel rewrite).
 */
export function apiUrl(path = "") {
  if (!path) return RAW_API_BASE || "/";
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${normalized}` : normalized;
}

/**
 * Shared fetch wrapper that resolves API paths consistently via apiUrl().
 */
export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), options);
}

/**
 * Injects Cloudinary responsive transforms (f_auto,q_auto,w_800) when serving
 * Cloudinary-hosted images, without altering non-Cloudinary URLs.
 */
export function optimizeCloudinaryUrl(url = "", width = 800) {
  if (typeof url !== "string") return "";
  const marker = "/image/upload/";
  if (!url.includes("res.cloudinary.com") || !url.includes(marker)) {
    return url;
  }
  const [prefix, rest] = url.split(marker);
  if (!rest || rest.startsWith("f_auto")) {
    return url;
  }
  return `${prefix}${marker}f_auto,q_auto,w_${width}/${rest}`;
}

/**
 * Resolves uploaded or static media URLs safely for both dev and production.
 * Never rewrites to localhost in production.
 */
export function resolveMediaUrl(url = "") {
  if (typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return optimizeCloudinaryUrl(trimmed);
  }

  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/uploads/")) {
    return RAW_API_BASE ? `${RAW_API_BASE}${trimmed}` : trimmed;
  }

  return trimmed;
}
