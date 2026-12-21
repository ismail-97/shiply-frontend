"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { ChatComposer } from "./chat-composer";
import { MessageFiles } from "./message-files";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authedApi, useSession } from "@/lib/auth/session";
import type { ChatRef, Message, MessagePage, ReadState } from "@/lib/chat/types";
import { announceRead } from "@/lib/chat/use-unread";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { useChatRoom, useRealtime } from "@/lib/realtime";
import { formatDay, formatTime } from "@/lib/shipments/format";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { cn } from "@/lib/utils";

const PAGE = 30;
const TYPING_EVERY_MS = 2000;
const TYPING_SHOWN_MS = 3500;

/** Merges by id, oldest first: a live message may also arrive with a page. */
function merge(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map([...current, ...incoming].map((m) => [m.id, m]));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** The team's conversation about one shipment or ticket. */
export function ChatPanel({
  dict,
  lang,
  targetType,
  targetId,
}: ChatRef & {
  dict: Pick<Dictionary, "chat" | "errors" | "files" | "master">;
  lang: string;
}) {
  const t = dict.chat;
  const session = useSession();
  const me = session.status === "authenticated" ? session.session.user.id : null;
  const [messages, setMessages] = useState<Message[]>([]);
  const [reads, setReads] = useState<ReadState[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typist, setTypist] = useState<string | null>(null);
  const typistTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTyped = useRef(0);
  const list = useRef<HTMLOListElement>(null);
  const atEnd = useRef(true);
  const room = useChatRoom({ targetType, targetId });
  const path = `/${targetType}s/${targetId}/messages`;
  const elsewhere = (chat: ChatRef) => chat.targetType !== targetType || chat.targetId !== targetId;

  // An unmatched import carries its importer's id, but someone else wrote it.
  const mine = (m: Message) => (!m.imported || m.mapped) && m.author.id === me;

  function markRead() {
    authedApi(`${path}/read`, { method: "POST" })
      .then(announceRead)
      .catch(() => {});
  }

  const fetchPage = (wanted: number) =>
    authedApi<MessagePage>(`${path}?page=${wanted}&limit=${PAGE}`);

  function apply(res: MessagePage, wanted: number) {
    setMessages((current) => merge(current, res.items));
    setReads(res.reads);
    if (wanted >= page) setHasMore(res.meta.hasMore);
    setPage((p) => Math.max(p, wanted));
    setError(null);
  }

  const fail = (err: unknown) => setError(errorMessage(err, dict.errors));
  const load = (wanted: number) =>
    fetchPage(wanted)
      .then((res) => apply(res, wanted))
      .catch(fail);

  useEffect(() => {
    if (!me) return;
    fetchPage(1)
      .then((res) => {
        apply(res, 1);
        markRead();
      })
      .catch(fail);
    return () => clearTimeout(typistTimer.current);
    // Only a different chat or person starts over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetType, targetId, me]);

  useRealtime("connect", () => void load(1));
  useRealtime("message:new", (m) => {
    if (elsewhere(m)) return;
    setMessages((current) => merge(current, [m]));
    if (m.author.id !== me) {
      setTypist(null);
      markRead();
    }
  });
  useRealtime("message:read", (read) => {
    if (elsewhere(read)) return;
    setReads((current) => [...current.filter((r) => r.userId !== read.userId), read]);
  });
  useRealtime("typing", (who) => {
    if (elsewhere(who) || who.userId === me) return;
    setTypist(who.name);
    clearTimeout(typistTimer.current);
    typistTimer.current = setTimeout(() => setTypist(null), TYPING_SHOWN_MS);
  });

  // Follow the conversation, but stay put when older messages are added above.
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  const last = messages.at(-1);
  const seenBy =
    last && mine(last)
      ? reads.filter((r) => r.userId !== me && r.lastReadAt >= last.createdAt).map((r) => r.name)
      : [];

  return (
    <section aria-label={t.title} className="flex h-[78dvh] flex-col gap-1.5 text-sm">
      {error && <Alert>{error}</Alert>}

      <ol
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget;
          atEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        onLoadCapture={(e) => {
          if (atEnd.current) e.currentTarget.scrollTop = e.currentTarget.scrollHeight;
        }}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl bg-surface p-2"
      >
        {hasMore && (
          <li className="text-center">
            <Button size="sm" variant="ghost" onClick={() => void load(page + 1)}>
              {t.earlier}
            </Button>
          </li>
        )}
        {messages.length === 0 && <li className="text-muted">{t.empty}</li>}
        {messages.map((m, i) => {
          // The date is written once, above the first message of each day.
          const day = formatDay(m.createdAt, lang);
          const newDay = i === 0 || formatDay(messages[i - 1].createdAt, lang) !== day;
          return (
            <Fragment key={m.id}>
              {newDay && (
                <li className="self-center rounded-full bg-background px-3 py-0.5 text-xs font-medium text-muted shadow-xs">
                  {day}
                </li>
              )}
              <li
                className={cn(
                  "max-w-[85%] shrink-0 rounded-xl px-3 py-2",
                  mine(m) ? "self-end bg-accent-soft" : "self-start bg-background shadow-xs",
                )}
              >
                <p className="text-xs font-medium text-muted">{m.author.name}</p>
                {m.files.length > 0 && (
                  <MessageFiles
                    dict={dict}
                    lang={lang}
                    files={m.files}
                    sentAt={m.createdAt}
                    onError={setError}
                  />
                )}
                {m.body && (
                  <p dir="auto" className="break-words whitespace-pre-wrap">
                    {m.body}
                  </p>
                )}
                <p className="mt-0.5 text-end text-[11px] text-muted">
                  {formatTime(m.createdAt, lang)}
                  {m.imported && ` · ${t.imported}`}
                </p>
              </li>
            </Fragment>
          );
        })}
      </ol>

      <p aria-live="polite" className="min-h-4 text-end text-xs text-muted">
        {typist
          ? format(t.typing, { name: typist })
          : seenBy.length > 0 && format(t.seenBy, { names: seenBy.join(", ") })}
      </p>

      <ChatComposer
        dict={dict}
        lang={lang}
        targetType={targetType}
        targetId={targetId}
        onTyping={() => {
          if (Date.now() - lastTyped.current > TYPING_EVERY_MS) {
            lastTyped.current = Date.now();
            room.typing();
          }
        }}
        onSent={(sent) => setMessages((current) => merge(current, [sent]))}
        onError={setError}
      />
    </section>
  );
}
