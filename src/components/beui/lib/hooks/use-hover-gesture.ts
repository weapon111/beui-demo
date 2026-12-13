import { useCallback, useRef } from "react";

export function useHoverGesture(onHover?: () => void, delay = 120) {
  const timer = useRef<number | null>(null);
  const clear = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const handleEnter = useCallback(() => {
    clear();
    timer.current = window.setTimeout(() => onHover?.(), delay);
  }, [clear, delay, onHover]);
  const handleLeave = useCallback(() => clear(), [clear]);
  return { onPointerEnter: handleEnter, onPointerLeave: handleLeave, onFocus: handleEnter, onBlur: handleLeave };
}
