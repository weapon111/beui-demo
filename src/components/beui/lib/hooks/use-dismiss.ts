import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

export interface DismissOptions<T extends HTMLElement = HTMLElement> {
  onDismiss?: () => void;
  closeOnEscape?: boolean;
  closeOnOutsidePointer?: boolean;
  /**
   * Element considered "inside" for outside-pointer dismissal. When omitted,
   * the ref returned by the hook is used instead.
   */
  ref?: RefObject<T | null>;
  /** Return true for targets that should not count as an outside press. */
  ignore?: (target: Element) => boolean;
}

export function useDismiss<T extends HTMLElement>({
  onDismiss,
  closeOnEscape = true,
  closeOnOutsidePointer = true,
  ref: externalRef,
  ignore,
}: DismissOptions<T> = {}) {
  const ownRef = useRef<T | null>(null);
  const callback = useRef(onDismiss);
  const ignoreRef = useRef(ignore);
  useLayoutEffect(() => {
    callback.current = onDismiss;
    ignoreRef.current = ignore;
  });
  const elementRef = externalRef ?? ownRef;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && closeOnEscape) callback.current?.();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!closeOnOutsidePointer) return;
      const target = event.target as Node | null;
      if (!target) return;
      if (target instanceof Element && ignoreRef.current?.(target)) return;
      const element = elementRef.current;
      if (element && !element.contains(target)) callback.current?.();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [closeOnEscape, closeOnOutsidePointer, elementRef]);

  return ownRef;
}
