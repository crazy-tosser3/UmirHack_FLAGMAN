import { cn } from "@lib/utils";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  as?: "h1" | "h2";
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export const PageHeader = ({ title, as: Heading = "h1", meta, actions, className }: PageHeaderProps) => (
  <div className={cn("flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3", className)}>
    <div className="flex min-w-0 items-baseline gap-3">
      <Heading className={cn("truncate font-display font-medium", Heading === "h1" ? "text-xl" : "text-base")}>
        {title}
      </Heading>
      {meta != null && meta !== false && (
        <span className="shrink-0 text-sm tabular-nums text-muted">{meta}</span>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);
