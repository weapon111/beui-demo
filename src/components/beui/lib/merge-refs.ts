import type { Ref, RefCallback } from "react";

/**
 * Combine several refs (callback or object refs) into one callback ref.
 * Usage: `ref={mergeRefs(childRef, localRef)}`, or imperatively
 * `mergeRefs(childRef)(node)` from another ref callback.
 * Callback refs that return a cleanup function (React 19 style) are
 * honoured: the merged ref returns a cleanup that runs them all.
 */
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
  return (node: T | null) => {
    const cleanups: Array<() => void> = [];
    for (const ref of refs) {
      if (typeof ref === "function") {
        const cleanup = (ref as RefCallback<T>)(node);
        if (typeof cleanup === "function") cleanups.push(cleanup);
      } else if (ref) {
        (ref as { current: T | null }).current = node;
      }
    }
    if (cleanups.length > 0) {
      return () => {
        for (const cleanup of cleanups) cleanup();
      };
    }
    return undefined;
  };
}
