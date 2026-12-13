"use client";

import {
  type AnimationPlaybackControls,
  animate,
  type HTMLMotionProps,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from "react";
import { EASE_OUT, SPRING_MORPH } from "../lib/ease";
import { cn } from "../lib/utils";

// The bottom edge glides to the new size; a little quicker when shrinking,
// since the content inside has already gone.
const GROW = { duration: 0.3, ease: EASE_OUT } as const;
const SHRINK = { duration: 0.24, ease: EASE_OUT } as const;

export interface ClipResizeFrameProps extends Omit<HTMLMotionProps<"div">, "children" | "style"> {
  style?: CSSProperties;
  /**
   * Which size follows the content. "y": the bottom edge glides as the height
   * changes. "x": both ends glide in or out from the centre as the width
   * changes, on a morph spring, for pills and chips. Default: "y"
   */
  axis?: "x" | "y";
  /**
   * With axis "y", which edge moves. "top" is for a panel anchored at its
   * bottom, such as a list opening above an input: its top edge glides and its
   * content stays against the bottom. Default: "bottom"
   */
  edge?: "top" | "bottom";
  /** Outer corner radius in px. The surface inside uses one less. */
  radius?: number;
  /** Classes for the content box (padding goes here). */
  contentClassName?: string;
  children: ReactNode;
}

/**
 * A bordered card whose bottom edge glides when its content grows or shrinks,
 * without animating height. The layout changes at once; a clip on the card
 * hides the difference and slides it away. The border is the 1px gap between
 * two clipped layers (the frame in the border colour, the surface inside it),
 * so the bottom line travels with the content.
 */
export function ClipResizeFrame({
  axis = "y",
  edge = "bottom",
  radius = 18,
  contentClassName,
  className,
  style,
  children,
  ...rest
}: ClipResizeFrameProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const initial = useRef(true);
  const size = useMotionValue({ width: 0, height: 0 });
  const [width, height] = [size.get().width, size.get().height];
  const targetWidth = useTransform(size, (value) => value.width);
  const targetHeight = useTransform(size, (value) => value.height);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      const next = { width: inner.offsetWidth, height: inner.offsetHeight };
      const current = size.get();
      if (current.width === next.width && current.height === next.height) return;

      if (initial.current || reducedMotion) {
        size.set(next);
        initial.current = false;
        return;
      }

      const controls = animate(size, next, {
        duration: axis === "x" ? 0.34 : 0.28,
        ease: axis === "x" ? SPRING_MORPH : EASE_OUT,
      });
      return () => controls.stop();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [axis, reducedMotion, size]);

  const clipStyle: CSSProperties =
    axis === "x"
      ? { borderRadius: radius, clipPath: "inset(0 0 0 0 round " + radius + "px)" }
      : {
          borderRadius: radius,
          clipPath:
            edge === "top"
              ? "inset(0 0 0 0 round " + radius + "px)"
              : "inset(0 0 0 0 round " + radius + "px)",
        };

  return (
    <motion.div
      ref={outerRef}
      className={cn("relative", className)}
      style={{ width: targetWidth, height: targetHeight, ...style }}
      {...rest}
    >
      <div
        ref={innerRef}
        className={cn("absolute inset-0 overflow-hidden", contentClassName)}
        style={clipStyle}
      >
        {children}
      </div>
    </motion.div>
  );
}
