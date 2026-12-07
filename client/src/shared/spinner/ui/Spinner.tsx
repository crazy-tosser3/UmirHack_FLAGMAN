import { cn } from "@lib/utils";
import { LuLoaderCircle } from "react-icons/lu";

export const Spinner = ({ className, size = 20 }: { className?: string; size?: number }) => (
  <LuLoaderCircle
    size={size}
    strokeWidth={1.5}
    role="status"
    aria-label="Загрузка"
    className={cn("animate-spin text-muted", className)}
  />
);
