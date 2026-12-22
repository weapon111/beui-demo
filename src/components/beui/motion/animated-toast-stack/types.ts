import type { ReactNode } from "react";

export type ToastStatus = "loading" | "neutral" | "info" | "success" | "warning" | "error";

export type ToastPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface AnimatedToastAction {
  label: string;
  onClick: () => void;
}

export interface AnimatedToast {
  id: string;
  title: string;
  description?: string;
  status?: ToastStatus;
  icon?: ReactNode;
  action?: AnimatedToastAction;
  /** Auto-dismiss after this many ms. `0` (or a loading toast without a duration) keeps it until dismissed/updated. */
  duration?: number;
  /** When false, no close button and no swipe-to-dismiss. Default: true. */
  dismissible?: boolean;
}

/** Input for `showToast`; an explicit `id` replaces/updates the toast with that id. */
export type ToastInput = Omit<AnimatedToast, "id"> & { id?: string };

/** Backwards-compatible alias for the pre-rename toast type. */
export type ToastItem = AnimatedToast;

export interface ToastClassNames {
  root?: string;
  surface?: string;
  item?: string;
  icon?: string;
  title?: string;
  description?: string;
  action?: string;
  dismiss?: string;
  more?: string;
}

export interface ToastStackLabels {
  dismiss?: string;
  region?: string;
  more?: string | ((count: number) => string);
}

export interface UseAnimatedToastStackOptions {
  defaultDuration?: number;
  limit?: number;
  /** When true (default), `pause()`/`resume()` freeze and restart auto-dismiss timers. */
  pauseOnHover?: boolean;
}
