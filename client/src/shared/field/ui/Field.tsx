import { cn } from "@lib/utils";
import type { ReactNode } from "react";

interface FieldProps {
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const Field = ({ label, hint, className, children }: FieldProps) => (
  <label className={cn("flex flex-col gap-1.5 text-sm", className)}>
    <span className="text-muted">{label}</span>
    {children}
    {hint && <span className="text-xs text-faint">{hint}</span>}
  </label>
);
