import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const AdminDataContext = createContext(null);

export const CACHE_STALE_MS = 20000;

export function formatRelativeTime(isoString, nowMs = Date.now()) {
  if (!isoString) return "";
  const ts = new Date(isoString).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} ${diffMin === 1 ? "minute" : "minutes"} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} ${diffHr === 1 ? "hour" : "hours"} ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`;
}

export function formatExactDateTime(isoString) {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PK", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function useAdminData() {
  return useContext(AdminDataContext);
}

/**
 * Stale-while-revalidate hook for Admin SPA pages.
 * Renders cached data immediately on route switch without showing a loading spinner.
 */
export function useAdminCachedQuery(cacheKey, fetcher, { enabled = true } = {}) {
  const ctx = useAdminData();
  const cached = ctx?.getCached(cacheKey);
  const [data, setData] = useState(() => cached?.data ?? null);
  const [loading, setLoading] = useState(() => !cached);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const refetch = useCallback(
    async ({ silent = false } = {}) => {
      if (!enabled) return null;
      if (!silent && !ctx?.getCached(cacheKey)) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      try {
        const result = await fetcherRef.current();
        ctx?.setCached(cacheKey, result);
        setData(result);
        setError("");
        return result;
      } catch (err) {
        setError(err.message || "Failed to load data.");
        throw err;
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cacheKey, ctx, enabled]
  );

  useEffect(() => {
    if (!enabled) return undefined;
    const entry = ctx?.getCached(cacheKey);
    let cancelled = false;
    if (entry) {
      if (Date.now() - entry.updatedAt < CACHE_STALE_MS) {
        return undefined;
      }
      Promise.resolve().then(() => {
        if (!cancelled) refetch({ silent: true }).catch(() => {});
      });
      return () => {
        cancelled = true;
      };
    }
    Promise.resolve().then(() => {
      if (!cancelled) refetch({ silent: false }).catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [cacheKey, enabled, ctx, refetch]);

  const activeData = cached?.data ?? data;
  const activeLoading = cached ? false : loading;

  return { data: activeData, setData, loading: activeLoading, refreshing, error, refetch };
}
