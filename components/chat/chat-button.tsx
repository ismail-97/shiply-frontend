"use client";

import { MessageCircle, X } from "lucide-react";
import { useState, type SyntheticEvent } from "react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { ChatRef } from "@/lib/chat/types";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { ChatPanel } from "./chat-panel";

const stop = (e: SyntheticEvent) => e.stopPropagation();

/** The chat icon of a shipment or ticket, with its unread count, and the window it opens. */
export function ChatButton({
  dict,
  lang,
  targetType,
  targetId,
  name,
  unread,
  className,
}: ChatRef & {
  dict: Pick<Dictionary, "chat" | "errors" | "table" | "files" | "master">;
  lang: string;
  /** Whose chat it is, for the window title and screen readers. */
  name: string;
  unread?: number;
  className?: string;
}) {
  const t = dict.chat;
  const [open, setOpen] = useState(false);
  const label = `${t.title}: ${name}`;
  return (
    // The window is drawn elsewhere, but its events still travel up to the card or row around it.
    <span className="contents" onClick={stop} onKeyDown={stop} onDragStart={stop}>
      <button
        type="button"
        aria-label={unread ? `${label}, ${format(t.unread, { count: unread })}` : label}
        title={t.title}
        onClick={() => setOpen(true)}
        className={cn(
          "relative grid size-7 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent",
          unread && "text-accent-text",
          className,
        )}
      >
        <MessageCircle aria-hidden className="size-4" />
        {!!unread && (
          <span className="absolute -end-1 -top-1 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] leading-4 font-semibold text-white tabular-nums">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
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
    </span>
  );
}
