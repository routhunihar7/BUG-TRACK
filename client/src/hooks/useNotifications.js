import { useCallback, useEffect, useRef, useState } from "react";
import { notificationService } from "../services/notificationService";
import { isCanceledError } from "../services/api";

export function useNotifications(enabled = false, pollIntervalMs = 30000) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!enabled) return;
    try {
      const data = await notificationService.getUnreadCount();
      setUnreadCount(data.unreadCount ?? 0);
    } catch (err) {
      if (!isCanceledError(err)) {
        // Silent background poll failure
      }
    }
  }, [enabled]);

  const fetchNotifications = useCallback(async () => {
    if (!enabled) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const [listData, countData] = await Promise.all([
        notificationService.getNotifications(controller.signal),
        notificationService.getUnreadCount(controller.signal),
      ]);
      setNotifications(listData.notifications || []);
      setUnreadCount(countData.unreadCount ?? 0);
    } catch (err) {
      if (!isCanceledError(err)) {
        setError("Failed to load notifications");
      }
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const markAsRead = useCallback(async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // handled in UI if needed
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // handled in UI if needed
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const timer = setTimeout(() => {
      fetchUnreadCount();
    }, 0);
    const interval = setInterval(fetchUnreadCount, pollIntervalMs);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      abortRef.current?.abort();
    };
  }, [enabled, pollIntervalMs, fetchUnreadCount]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
  };
}
