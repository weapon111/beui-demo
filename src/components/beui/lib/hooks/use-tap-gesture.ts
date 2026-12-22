import { useRef } from "react";

/** Minimal pointer shape so native PointerEvent and React.PointerEvent both fit. */
export interface TapPointerEvent {
  clientX: number;
  clientY: number;
}

export function useTapGesture(onTap?: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const drop = () => {
    start.current = null;
  };
  return {
    onPointerDown: (event: TapPointerEvent) => {
      start.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp: (event: TapPointerEvent) => {
      if (!start.current) return;
      const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y);
      if (distance < 10) onTap?.();
      start.current = null;
    },
    onPointerCancel: drop,
    /** Forget any in-progress tap (e.g. pointer cancelled / gesture aborted). */
    drop,
  };
}
