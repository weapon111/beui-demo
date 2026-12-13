import { useEffect, useState, type ReactNode } from "react";

export function PresenceGate({ open, duration = 220, children }: { open: boolean; duration?: number; children: ReactNode }) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) setMounted(true);
    else {
      const timer = window.setTimeout(() => setMounted(false), duration);
      return () => window.clearTimeout(timer);
    }
  }, [open, duration]);
  if (!mounted) return null;
  return <>{children}</>;
}
