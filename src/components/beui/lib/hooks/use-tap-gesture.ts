import { useRef } from "react";

export function useTapGesture(onTap?: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (event: React.PointerEvent) => {
      start.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp: (event: React.PointerEvent) => {
      if (!start.current) return;
      const distance = Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y);
      if (distance < 10) onTap?.();
      start.current = null;
    },
    onPointerCancel: () => { start.current = null; },
  };
}
