"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnimatedToast, ToastInput, UseAnimatedToastStackOptions } from "./types";

export type { UseAnimatedToastStackOptions } from "./types";

let sequence = 0;

function createId() {
  sequence += 1;
  return `toast-${Date.now()}-${sequence}`;
}

export function useAnimatedToastStack(options: UseAnimatedToastStackOptions = {}) {
  const { defaultDuration = 4200, limit = 4, pauseOnHover = true } = options;
  const [toasts, setToasts] = useState<AnimatedToast[]>([]);
  const timers = useRef<Map<string, number>>(new Map());
  const paused = useRef(false);

  const clearTimer = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const startTimer = useCallback(
    (toast: AnimatedToast) => {
      clearTimer(toast.id);
      // Loading toasts persist until updated/dismissed unless given a duration.
      const duration = toast.duration ?? (toast.status === "loading" ? 0 : defaultDuration);
      if (duration <= 0) return;
      const timer = window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== toast.id));
        timers.current.delete(toast.id);
      }, duration);
      timers.current.set(toast.id, timer);
    },
    [clearTimer, defaultDuration],
  );

  const showToast = useCallback(
    (toast: ToastInput) => {
      const item: AnimatedToast = { ...toast, id: toast.id ?? createId() };
      setToasts((current) => {
        const existing = current.findIndex((entry) => entry.id === item.id);
        const next =
          existing >= 0
            ? current.map((entry, index) => (index === existing ? item : entry))
            : [...current, item];
        return next.length > limit ? next.slice(next.length - limit) : next;
      });
      if (!paused.current) startTimer(item);
      return item.id;
    },
    [limit, startTimer],
  );

  const updateToast = useCallback(
    (id: string, patch: Partial<AnimatedToast>) => {
      setToasts((current) =>
        current.map((item) => {
          if (item.id !== id) return item;
          const next = { ...item, ...patch, id };
          if (!paused.current) startTimer(next);
          return next;
        }),
      );
    },
    [startTimer],
  );

  const dismissToast = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((current) => current.filter((item) => item.id !== id));
    },
    [clearTimer],
  );

  const clearToasts = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
    setToasts([]);
  }, []);

  const pause = useCallback(() => {
    if (!pauseOnHover) return;
    paused.current = true;
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, [pauseOnHover]);

  const resume = useCallback(() => {
    if (!pauseOnHover) return;
    paused.current = false;
    setToasts((current) => {
      current.forEach((toast) => startTimer(toast));
      return current;
    });
  }, [pauseOnHover, startTimer]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  return useMemo(
    () => ({ toasts, showToast, updateToast, dismissToast, clearToasts, setToasts, pause, resume }),
    [clearToasts, dismissToast, showToast, toasts, updateToast, pause, resume],
  );
}
