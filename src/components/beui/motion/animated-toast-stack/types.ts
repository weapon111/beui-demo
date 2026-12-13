import type { ReactNode } from "react";

export type ToastStatus = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  status?: ToastStatus;
  icon?: ReactNode;
  action?: ReactNode;
  duration?: number;
}

export interface ToastStackLabels {
  dismiss?: string;
  region?: string;
}
