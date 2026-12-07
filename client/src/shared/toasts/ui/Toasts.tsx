import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { LuCheck, LuCircleAlert, LuInfo } from "react-icons/lu";
import { useToastStore } from "../model/ToastStore";

const statusConfig = {
  error: { icon: LuCircleAlert, className: "text-danger" },
  info: { icon: LuInfo, className: "text-warn" },
  success: { icon: LuCheck, className: "text-ok" },
};

type ToastProps = {
  id: string;
  msg: string;
  status?: keyof typeof statusConfig;
};

const Toast = ({ id, msg, status = "info" }: ToastProps) => {
  const removeToast = useToastStore((state) => state.removeToast);

  const { icon: Icon, className } = statusConfig[status] || statusConfig.info;

  return (
    <motion.button
      type="button"
      role="alert"
      aria-live="polite"
      layout="position"
      className="flex max-w-sm items-center gap-2.5 rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm shadow-lg"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
      onClick={() => removeToast(id)}
    >
      <Icon {...ico} className={cn("shrink-0", className)} />
      <span>{msg}</span>
    </motion.button>
  );
};

export const Toasts = () => {
  const toasts = useToastStore((state) => state.toasts);

  return (
    <aside
      className="fixed right-4 z-50 flex flex-col items-end gap-2"
      style={{ bottom: "max(1rem, calc(env(safe-area-inset-bottom) + 1rem))" }}
    >
      <AnimatePresence mode="popLayout">
        {toasts.slice(-3).map((toast) => (
          <Toast key={toast.id} id={toast.id} msg={toast.msg} status={toast.status} />
        ))}
      </AnimatePresence>
      {toasts.length > 3 && <span className="text-xs tabular-nums text-muted">ещё {toasts.length - 3}</span>}
    </aside>
  );
};
