"use client";

import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import type { AnimatedToast, ToastClassNames, ToastStatus } from "./types";

export interface ToastBodyProps {
  toast: AnimatedToast;
  /** Compact pill rendering (single line, no description/action). */
  compact?: boolean;
  /** Number of additional toasts hidden behind this one (compact mode). */
  others?: number;
  onDismiss?: (id: string) => void;
  dismissLabel?: string;
  moreLabel?: string;
  classNames?: ToastClassNames;
  icons?: Partial<Record<ToastStatus, ReactNode>>;
  renderToast?: (toast: AnimatedToast) => ReactNode;
  reduce?: boolean;
}

const STATUS_DOT: Record<ToastStatus, string> = {
  loading: "bg-muted-foreground",
  neutral: "bg-muted-foreground",
  info: "bg-sky-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  error: "bg-red-500",
};

function DefaultIcon({ status, reduce }: { status: ToastStatus; reduce: boolean }) {
  if (status === "loading") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "block h-4 w-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground",
          !reduce && "animate-spin",
        )}
      />
    );
  }
  return <span aria-hidden="true" className={cn("block h-2 w-2 rounded-full", STATUS_DOT[status])} />;
}

export function ToastBody({
  toast,
  compact = false,
  others = 0,
  onDismiss,
  dismissLabel = "Dismiss toast",
  moreLabel,
  classNames,
  icons,
  renderToast,
  reduce = false,
}: ToastBodyProps) {
  if (renderToast) return <>{renderToast(toast)}</>;

  const status = toast.status ?? "neutral";
  const icon = toast.icon ?? icons?.[status];
  const canDismiss = toast.dismissible !== false && Boolean(onDismiss);

  return (
    <div
      role="status"
      className={cn("flex items-start gap-2.5 px-3.5 py-3", compact && "items-center py-2.5")}
    >
      <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center", classNames?.icon)}>
        {icon ?? <DefaultIcon status={status} reduce={reduce} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-sm font-medium leading-5", classNames?.title)}>
          {toast.title}
        </span>
        {!compact && toast.description && (
          <span className={cn("mt-0.5 block text-xs leading-5 text-muted-foreground", classNames?.description)}>
            {toast.description}
          </span>
        )}
        {!compact && toast.action && (
          <button
            type="button"
            onClick={toast.action.onClick}
            className={cn(
              "mt-2 inline-flex h-7 items-center rounded-full border border-border bg-secondary px-3 text-xs font-medium text-secondary-foreground transition hover:bg-secondary/80",
              classNames?.action,
            )}
          >
            {toast.action.label}
          </button>
        )}
      </span>
      {compact && others > 0 && moreLabel && (
        <span className={cn("shrink-0 text-xs text-muted-foreground", classNames?.more)}>{moreLabel}</span>
      )}
      {canDismiss && (
        <button
          type="button"
          onClick={() => onDismiss?.(toast.id)}
          aria-label={dismissLabel}
          className={cn(
            "shrink-0 rounded-full p-1 text-muted-foreground opacity-70 transition hover:bg-accent hover:opacity-100",
            classNames?.dismiss,
          )}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      )}
    </div>
  );
}
