import { ico } from "@lib/icon";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { LuMenu } from "react-icons/lu";
import { Navigation } from "./Navigation";

export const MobileMenu = () => {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="Открыть меню" className="btn btn-ghost btn-icon lg:hidden">
          <LuMenu {...ico} />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="animate-overlay-show fixed inset-0 z-40 bg-overlay lg:hidden" />

        <Dialog.Content className="animate-drawer-show fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col gap-8 border-r border-line bg-surface px-3 py-5 outline-none lg:hidden">
          <Dialog.Title className="px-2.5 font-display text-lg font-medium">Pantry</Dialog.Title>
          <Dialog.Description className="sr-only">Разделы приложения</Dialog.Description>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Navigation onNavigate={() => setOpen(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
