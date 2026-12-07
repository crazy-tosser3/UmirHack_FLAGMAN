import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import type { ReactNode } from "react";
import { LuCircleAlert, LuTriangleAlert } from "react-icons/lu";

interface NoticeProps {
  tone?: "danger" | "warn";
  className?: string;
  children: ReactNode;
}

export const Notice = ({ tone = "danger", className, children }: NoticeProps) => {
  const Icon = tone === "danger" ? LuCircleAlert : LuTriangleAlert;

  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cn(
        "flex items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm",
        tone === "danger" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn",
        className,
      )}
    >
      <Icon {...ico} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};
