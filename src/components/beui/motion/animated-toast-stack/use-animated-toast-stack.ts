import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ToastItem } from "./types";

let sequence = 0;

function createId() {
  sequence += 1;
  return `toast-${Date.now()}-${sequence}`;
}

export interface UseAnimatedToastStackOptions {
  defaultDuration?: number;
  limit?: number;
  pauseOnHover?: boolean;
}

export function useAnimatedToastStack(options: UseAnimatedToastStackOptions = {}) {
  const { defaultDuration = 4200, limit = 4, pauseOnHover = true } = options;
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<string, number>>(new Map());
  const hovered = useRef(false);

  const clearTimer = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const startTimer = useCallback((toast: ToastItem) => {
    clearTimer(toast.id);
    const duration = toast.duration ?? defaultDuration;
    if (duration <= 0) return;
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
      timers.current.delete(toast.id);
    }, duration);
    timers.current.set(toast.id, timer);
  }, [clearTimer, defaultDuration]);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const item: ToastItem = { ...toast, id: createId() };
    setToasts((current) => {
      const next = [...current, item];
      return next.length > limit ? next.slice(next.length - limit) : next;
    });
    if (!hovered.current) startTimer(item);
    return item.id;
  }, [limit, startTimer]);

  const updateToast = useCallback((id: string, patch: Partial<ToastItem>) => {
    setToasts((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }, []);

  const dismissToast = useCallback((id: string) => {
    clearTimer(id);
    setToasts((current) => current.filter((item) => item.id !== id));
  }, [clearTimer]);

  const clearToasts = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
    setToasts([]);
  }, []);

  const pause = useCallback(() => {
    hovered.current = true;
    timers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const resume = useCallback(() => {
    hovered.current = false;
    setToasts((current) => current.forEach((toast) => startTimer(toast)));
  }, [startTimer]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return useMemo(() => ({
    toasts, showToast, updateToast, dismissToast, clearToasts, setToasts, pause, resume,
  }), [clearToasts, dismissToast, showToast, toasts, updateToast, pause, resume]);
}
