import { cn } from "@lib/utils";
import type { ReactNode } from "react";

export type StatusTone = "ok" | "warn" | "danger" | "neutral";

const DOT: Record<StatusTone, string> = {
  ok: "bg-ok-dot",
  warn: "bg-warn-dot",
  danger: "bg-danger-dot",
  neutral: "bg-faint",
};

interface StatusTagProps {
  tone?: StatusTone;
  className?: string;
  children: ReactNode;
}

export const StatusTag = ({ tone = "neutral", className, children }: StatusTagProps) => (
  <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs tabular-nums", className)}>
    <i className={cn("size-1.5 shrink-0 rounded-full", DOT[tone])} />
    {children}
  </span>
);
