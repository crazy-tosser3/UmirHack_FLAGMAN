import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { LuX } from "react-icons/lu";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  aside?: ReactNode;
  size?: "sm" | "md";
  children: ReactNode;
}

export const Modal = ({ open, onOpenChange, title, description, aside, size = "md", children }: ModalProps) => (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="animate-overlay-show fixed inset-0 z-40 bg-overlay" />

      <Dialog.Content
        className={cn(
          "animate-content-show fixed inset-0 z-50 m-auto h-fit max-h-[85dvh] w-[calc(100%-2rem)] overflow-auto rounded-xl border border-line bg-surface p-6 shadow-xl outline-none",
          size === "sm" ? "max-w-md" : "max-w-lg",
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Dialog.Title className="truncate font-display text-lg font-medium">{title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {aside}
            <Dialog.Close asChild>
              <button type="button" aria-label="Закрыть" className="btn btn-ghost btn-icon btn-sm">
                <LuX {...ico} />
              </button>
            </Dialog.Close>
          </div>
        </div>

        <div className="mt-5">{children}</div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);
