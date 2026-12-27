"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A panel over the end edge (right in LTR, left in RTL) showing one record or a form. */
export function Drawer({
  open,
  onClose,
  title,
  closeLabel,
  footer,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel: string;
  /** Actions that stay in view while the content scrolls. */
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "drawer-enter fixed inset-y-0 end-0 z-50 flex w-full max-w-xl flex-col bg-background shadow-2xl outline-none",
            className,
          )}
        >
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <Dialog.Title className="min-w-0 break-words text-lg font-semibold tracking-tight">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label={closeLabel}
              className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </header>
          <div className="flex-1 overflow-y-auto p-5">{children}</div>
          {footer && (
            <footer className="flex gap-3 border-t border-line px-5 py-3">{footer}</footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
