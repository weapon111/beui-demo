import { useEffect, useRef } from "react";

export function useRowCursor<T extends HTMLElement>(activeIndex: number, count: number) {
  const containerRef = useRef<T | null>(null);
  useEffect(() => {
    const container = containerRef.current;
    if (!container || count === 0) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>("[data-row-index]"));
    rows[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, count]);
  return containerRef;
}
