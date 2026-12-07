import { cn } from "@lib/utils";
import type { ReactNode } from "react";

interface ModuleProps {
  className?: string;
  children: ReactNode;
}

export const DashboardModule = ({ className, children }: ModuleProps) => (
  <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface", className)}>
    {children}
  </section>
);
