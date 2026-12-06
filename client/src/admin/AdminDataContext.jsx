import { useCallback, useEffect, useRef, useState } from "react";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./api";
import { apiUrl } from "../lib/mediaUrl";
import { showToast } from "../lib/toast";
import { AdminDataContext, CACHE_STALE_MS } from "./adminDataHooks";

export function AdminDataProvider({ active, children }) {
  const cacheRef = useRef(new Map());
  const [, setVersion] = useState(0);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sseConnected, setSseConnected] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const bumpVersion = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const getCached = useCallback((key) => {
    return cacheRef.current.get(key) || null;
  }, []);

  const setCached = useCallback(
    (key, data) => {
      cacheRef.current.set(key, { data, updatedAt: Date.now() });
      bumpVersion();
    },
    [bumpVersion]
  );

  const invalidateCache = useCallback(
    (prefix) => {
      if (!prefix) {
        cacheRef.current.clear();
      } else {
        for (const k of cacheRef.current.keys()) {
          if (k === prefix || k.startsWith(`${prefix}:`)) {
            cacheRef.current.delete(k);
          }
        }
      }
      bumpVersion();
    },
    [bumpVersion]
  );

  const fetchNotifications = useCallback(async () => {
    if (!active) return;
    try {
      const res = await getNotifications(30);
      setNotifications(res.notifications || []);
      setUnreadCount(typeof res.unreadCount === "number" ? res.unreadCount : 0);
    } catch {
      // Ignore transient errors
    }
  }, [active]);

  // Update relative timestamps every 30s
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [active]);

  // Real-time SSE stream with automatic fallback polling
  useEffect(() => {
    if (!active) return undefined;

    let es = null;
    let fallbackTimer = null;
    let closed = false;

    Promise.resolve().then(() => {
      if (!closed) fetchNotifications();
    });

    const startFallbackPolling = () => {
      if (fallbackTimer) return;
      fallbackTimer = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState === "visible") {
          fetchNotifications();
        }
      }, 20000);
    };

    const stopFallbackPolling = () => {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    };

    if (typeof EventSource !== "undefined") {
      try {
        es = new EventSource(apiUrl("/api/admin/notifications/stream"), {
          withCredentials: true,
        });

        es.addEventListener("connected", () => {
          if (closed) return;
          setSseConnected(true);
          stopFallbackPolling();
        });

        es.addEventListener("notification", (event) => {
          if (closed) return;
          try {
            const item = JSON.parse(event.data);
            setNotifications((prev) => {
              if (prev.some((n) => n.eventKey === item.eventKey || (item._id && n._id === item._id))) {
                return prev;
              }
              setUnreadCount((c) => c + (item.read ? 0 : 1));
              return [item, ...prev].slice(0, 40);
            });
            if (item.kind === "table_booking") {
              invalidateCache("bookings");
            } else {
              invalidateCache("orders");
              invalidateCache("takeaway");
            }
            invalidateCache("overview");
            showToast(`${item.title}: ${item.customerName} (${item.reference})`, "info");
          } catch {
            // Ignore malformed payload
          }
        });

        es.addEventListener("notification_read", (event) => {
          if (closed) return;
          try {
            const { id } = JSON.parse(event.data);
            setNotifications((prev) =>
              prev.map((n) => (n._id === id ? { ...n, read: true } : n))
            );
            setUnreadCount((c) => Math.max(0, c - 1));
          } catch {
            // ignore
          }
        });

        es.addEventListener("notifications_all_read", () => {
          if (closed) return;
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          setUnreadCount(0);
        });

        es.addEventListener("data_changed", (event) => {
          if (closed) return;
          try {
            const { entity } = JSON.parse(event.data);
            if (entity === "booking") invalidateCache("bookings");
            if (entity === "order") {
              invalidateCache("orders");
              invalidateCache("takeaway");
            }
            invalidateCache("overview");
          } catch {
            // ignore
          }
        });

        es.onerror = () => {
          if (closed) return;
          setSseConnected(false);
          startFallbackPolling();
        };
      } catch {
        startFallbackPolling();
      }
    } else {
      startFallbackPolling();
    }

    return () => {
      closed = true;
      if (es) es.close();
      stopFallbackPolling();
      setSseConnected(false);
    };
  }, [active, fetchNotifications, invalidateCache]);

  const markRead = useCallback(async (id) => {
    if (!id) return;
    setNotifications((prev) => {
      const target = prev.find((n) => n._id === id);
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      return prev.map((n) => (n._id === id ? { ...n, read: true } : n));
    });
    try {
      await markNotificationRead(id);
    } catch {
      // ignore
    }
  }, []);

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      // ignore
    }
  }, []);

  return (
    <AdminDataContext.Provider
      value={{
        getCached,
        setCached,
        invalidateCache,
        notifications,
        unreadCount,
        sseConnected,
        nowTick,
        markRead,
        markAllRead,
        refreshNotifications: fetchNotifications,
        CACHE_STALE_MS,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}
