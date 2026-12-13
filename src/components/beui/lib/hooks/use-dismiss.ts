import { useEffect, useRef } from "react";

export interface DismissOptions {
  onDismiss?: () => void;
  closeOnEscape?: boolean;
  closeOnOutsidePointer?: boolean;
}

export function useDismiss<T extends HTMLElement>({
  onDismiss,
  closeOnEscape = true,
  closeOnOutsidePointer = true,
}: DismissOptions = {}) {
  const ref = useRef<T | null>(null);
  const callback = useRef(onDismiss);
  callback.current = onDismiss;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && closeOnEscape) callback.current?.();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!closeOnOutsidePointer) return;
      const element = ref.current;
      if (element && !element.contains(event.target as Node)) callback.current?.();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [closeOnEscape, closeOnOutsidePointer]);

  return ref;
}
