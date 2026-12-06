import { useEffect, useRef, useState, useCallback } from "react";

const ACTIVE_ORDER_STATUSES = new Set(["pending", "confirmed", "ready"]);

/**
 * Polls an order status fetcher every `intervalMs` while status is active
 * (pending, confirmed, ready), stops on terminal statuses, and pauses when
 * the browser tab is hidden.
 */
export function useOrderPolling({ enabled, status, onPoll, intervalMs = 10000 }) {
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(onPoll);

  useEffect(() => {
    pollRef.current = onPoll;
  }, [onPoll]);

  const markUpdated = useCallback(() => {
    setLastUpdated(new Date());
  }, []);

  const normalizedStatus = String(status || "").toLowerCase();
  const isActive = Boolean(enabled) && ACTIVE_ORDER_STATUSES.has(normalizedStatus);

  useEffect(() => {
    if (!isActive) return undefined;

    let timerId = null;

    const runPoll = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        await pollRef.current?.();
        setLastUpdated(new Date());
      } catch {
        // Keep polling on transient network errors
      }
    };

    const startTimer = () => {
      if (timerId) clearInterval(timerId);
      timerId = setInterval(runPoll, intervalMs);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        runPoll();
        startTimer();
      } else if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    if (document.visibilityState === "visible") {
      startTimer();
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (timerId) clearInterval(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isActive, intervalMs]);

  return { lastUpdated, markUpdated, isPolling: isActive };
}
