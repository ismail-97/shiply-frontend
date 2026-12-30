"use client";

import { X } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import type { ChatRef } from "@/lib/chat/types";
import { ChatPanel } from "./chat-panel";

export type ChatDict = Pick<Dictionary, "chat" | "errors" | "table" | "files" | "master">;

/** The window a conversation opens in. */
export function ChatDialog({
  dict,
  lang,
  targetType,
  targetId,
  name,
  open,
  onOpenChange,
}: ChatRef & {
  dict: ChatDict;
  lang: string;
  /** Whose chat it is, for the window title. */
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent title={name} className="max-w-3xl p-3 [&>div]:mt-2">
          <DialogClose
            aria-label={dict.table.close}
            className="absolute end-2 top-2 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X aria-hidden className="size-4" />
          </DialogClose>
          <ChatPanel dict={dict} lang={lang} targetType={targetType} targetId={targetId} />
        </DialogContent>
      )}
    </Dialog>
  );
}
