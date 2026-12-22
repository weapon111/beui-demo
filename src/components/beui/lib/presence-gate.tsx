"use client";

import { usePresence } from "motion/react";
import { useEffect, type ReactNode } from "react";

export interface PresenceGateState {
  /** True while the gated content is entering/present; false while exiting. */
  isPresent: boolean;
  /**
   * Spread onto the exiting element: makes it inert and non-interactive
   * while its exit animation runs.
   */
  gate: { inert: boolean; style: { pointerEvents: "auto" | "none" } };
}

export interface PresenceGateProps {
  /** How long (ms) to keep exiting content mounted for its exit animation. */
  duration?: number;
  children: (state: PresenceGateState) => ReactNode;
}

/**
 * Render-prop gate used inside <AnimatePresence>: keeps exiting content
 * mounted for `duration` ms (so its exit animation can play), exposes
 * `isPresent`, and provides `gate` props that disable interaction while
 * exiting. Outside an <AnimatePresence>, content is simply present.
 */
export function PresenceGate({ duration = 220, children }: PresenceGateProps) {
  const [isPresent, safeToRemove] = usePresence();

  useEffect(() => {
    if (isPresent) return;
    const timer = window.setTimeout(() => safeToRemove?.(), duration);
    return () => window.clearTimeout(timer);
  }, [isPresent, duration, safeToRemove]);

  return (
    <>
      {children({
        isPresent,
        gate: {
          inert: !isPresent,
          style: { pointerEvents: isPresent ? "auto" : "none" },
        },
      })}
    </>
  );
}
