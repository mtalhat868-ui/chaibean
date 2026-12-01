import { apiUrl } from "./mediaUrl";

const DEFAULT_TIMEOUT_MS = 25000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

/**
 * Safely parses a Response body as JSON without ever throwing on HTML or empty bodies.
 */
export async function safeJson(response) {
  if (!response) return null;
  const text = await response.text().catch(() => "");
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isIdempotent(method = "GET") {
  const m = String(method).toUpperCase();
  return m === "GET" || m === "HEAD";
}

function getFriendlyErrorMessage(status, data, fallback) {
  if (data && typeof data.message === "string" && data.message.trim()) {
    return data.message.trim();
  }
  if (RETRYABLE_STATUSES.has(status) || status === 0) {
    return "Server is waking up, please wait a few seconds and try again.";
  }
  return fallback || `Request failed (${status}).`;
}

/**
 * Fetch wrapper with AbortController timeout (~25s), safeJson parsing,
 * and one automatic retry for network/502/503/504 errors on idempotent requests.
 */
export async function apiRequest(path, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retryOnColdStart = isIdempotent(options.method),
    ...fetchOptions
  } = options;

  const url = apiUrl(path);
  let attempt = 0;
  const maxAttempts = retryOnColdStart ? 2 : 1;

  while (attempt < maxAttempts) {
    attempt += 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...fetchOptions,
        signal: fetchOptions.signal || controller.signal,
      });
      clearTimeout(timer);

      if (RETRYABLE_STATUSES.has(response.status) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }

      const data = await safeJson(response);
      if (!response.ok) {
        const err = new Error(getFriendlyErrorMessage(response.status, data));
        err.status = response.status;
        err.data = data;
        throw err;
      }
      return { response, data };
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err?.name === "AbortError";
      const isNetwork = err?.name === "TypeError";
      if ((isAbort || isNetwork) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      if (isAbort) {
        const timeoutErr = new Error("Server is waking up, please wait a few seconds and try again.");
        timeoutErr.status = 504;
        throw timeoutErr;
      }
      if (isNetwork) {
        const netErr = new Error("Server is waking up, please wait a few seconds and try again.");
        netErr.status = 0;
        throw netErr;
      }
      throw err;
    }
  }
}
