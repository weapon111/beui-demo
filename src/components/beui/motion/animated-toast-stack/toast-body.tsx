import { type ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "../../lib/utils";
import { EASE_OUT } from "../../lib/ease";

export interface ToastBodyProps {
  title: string;
  description?: string;
  status?: "success" | "error" | "info" | "warning";
  icon?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

const statusClasses: Record<NonNullable<ToastBodyProps["status"]>, string> = {
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
  error: "border-red-500/30 bg-red-500/10 text-red-100",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-100",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-100",
};

export function ToastBody({ title, description, status = "info", icon, action, onDismiss, dismissLabel = "Dismiss" }: ToastBodyProps) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 24, scale: 0.98 }} transition={{ duration: 0.24, ease: EASE_OUT }} className={cn("flex w-[min(92vw,380px)] items-start gap-3 rounded-2xl border p-3.5 shadow-xl backdrop-blur", statusClasses[status])} role="status" aria-live="polite">
      {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5">{title}</p>
        {description && <p className="mt-1 text-xs leading-5 opacity-80">{description}</p>}
        {action && <div className="mt-2">{action}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label={dismissLabel} className="shrink-0 rounded-full p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      )}
    </motion.div>
  );
}
