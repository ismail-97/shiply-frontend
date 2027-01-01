"use client";

import { MessageCircle, Paperclip } from "lucide-react";
import { useId, useState } from "react";
import { useApiResource } from "@/hooks/use-api-resource";
import type { ChatRef, MessagePage } from "@/lib/chat/types";
import { useUnread } from "@/lib/chat/use-unread";
import { format } from "@/lib/i18n/format";
import { useRealtime } from "@/lib/realtime";
import { formatWhen } from "@/lib/shipments/format";
import { cn } from "@/lib/utils";
import { ChatDialog, type ChatDict } from "./chat-dialog";

/** The newest message of a conversation, marked while unread. Opens the conversation. */
export function ChatPreview({
  dict,
  lang,
  targetType,
  targetId,
  name,
}: ChatRef & {
  dict: ChatDict;
  lang: string;
  /** Whose chat it is, for the window title and screen readers. */
  name: string;
}) {
  const t = dict.chat;
  const textId = useId();
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const { data, error } = useApiResource<MessagePage>(
    `/${targetType}s/${targetId}/messages?limit=1`,
    dict.errors,
    version,
  );
  const unread = useUnread(targetType, [targetId])[targetId] ?? 0;
  const refresh = () => setVersion((v) => v + 1);
  useRealtime("connect", refresh);
  useRealtime("message:new", (m) => {
    if (m.targetType === targetType && m.targetId === targetId) refresh();
  });
  useRealtime("note:changed", (n) => {
    if (n.targetType === targetType && n.targetId === targetId) refresh();
  });

  const last = data?.items[0];
  const label = `${t.title}: ${name}`;
  return (
    <>
      <button
        type="button"
        aria-label={unread ? `${label}, ${format(t.unread, { count: unread })}` : label}
        aria-describedby={textId}
        onClick={() => setOpen(true)}
        className={cn(
          "flex w-full items-start gap-3 rounded-xl border border-line bg-background p-4 text-start text-sm transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent",
          unread > 0 && "border-accent bg-accent-soft",
        )}
      >
        <MessageCircle
          aria-hidden
          className={cn("mt-0.5 size-4 shrink-0 text-muted", unread > 0 && "text-accent-text")}
        />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="font-semibold">{t.title}</span>
            {unread > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs leading-5 font-semibold text-white tabular-nums">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </span>
          <span id={textId} className="mt-1 block min-h-10">
            {last ? (
              <>
                <span className="flex items-baseline justify-between gap-3 text-xs text-muted">
                  <bdi className="truncate font-medium">{last.author.name}</bdi>
                  <span className="shrink-0">{formatWhen(last.createdAt, lang)}</span>
                </span>
                <span className={cn("flex items-center gap-1.5", unread > 0 && "font-semibold")}>
                  {last.files.length > 0 && (
                    <Paperclip aria-hidden className="size-3.5 shrink-0 text-muted" />
                  )}
                  <bdi className="truncate">{last.body || t.quoteFiles}</bdi>
                </span>
              </>
            ) : (
              <span className="text-muted">{error ?? (data && t.empty)}</span>
            )}
          </span>
        </span>
      </button>
      <ChatDialog
        dict={dict}
        lang={lang}
        targetType={targetType}
        targetId={targetId}
        name={name}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
