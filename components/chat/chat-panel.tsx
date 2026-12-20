"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authedApi, useSession } from "@/lib/auth/session";
import type { ChatRef, Message, MessagePage, ReadState } from "@/lib/chat/types";
import { announceRead } from "@/lib/chat/use-unread";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { useChatRoom, useRealtime } from "@/lib/realtime";
import { formatWhen } from "@/lib/shipments/format";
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
  dict: Pick<Dictionary, "chat" | "errors">;
  lang: string;
}) {
  const t = dict.chat;
  const session = useSession();
  const me = session.status === "authenticated" ? session.session.user.id : null;
  const [messages, setMessages] = useState<Message[]>([]);
  const [reads, setReads] = useState<ReadState[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typist, setTypist] = useState<string | null>(null);
  const typistTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTyped = useRef(0);
  const list = useRef<HTMLOListElement>(null);
  const room = useChatRoom({ targetType, targetId });
  const path = `/${targetType}s/${targetId}/messages`;
  const elsewhere = (chat: ChatRef) => chat.targetType !== targetType || chat.targetId !== targetId;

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

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const sent = await authedApi<Message>(path, { body: { body } });
      setMessages((current) => merge(current, [sent]));
      setDraft("");
      setError(null);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    }
    setSending(false);
  }

  const last = messages.at(-1);
  const seenBy =
    last && last.author.id === me
      ? reads.filter((r) => r.userId !== me && r.lastReadAt >= last.createdAt).map((r) => r.name)
      : [];

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-line bg-background p-4 text-sm">
      <h2 className="font-semibold">{t.title}</h2>
      <p className="text-xs text-muted">{t.internal}</p>
      {error && <Alert>{error}</Alert>}

      <ol ref={list} className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {hasMore && (
          <li className="text-center">
            <Button size="sm" variant="ghost" onClick={() => void load(page + 1)}>
              {t.earlier}
            </Button>
          </li>
        )}
        {messages.length === 0 && <li className="text-muted">{t.empty}</li>}
        {messages.map((m) => (
          <li
            key={m.id}
            className={cn(
              "max-w-[85%] rounded-xl px-3 py-2",
              m.author.id === me ? "self-end bg-accent-soft" : "self-start bg-surface",
            )}
          >
            <p className="text-xs text-muted">
              {m.author.name} · {formatWhen(m.createdAt, lang)}
            </p>
            <p dir="auto" className="break-words whitespace-pre-wrap">
              {m.body}
            </p>
          </li>
        ))}
      </ol>

      <p aria-live="polite" className="min-h-4 text-end text-xs text-muted">
        {typist
          ? format(t.typing, { name: typist })
          : seenBy.length > 0 && format(t.seenBy, { names: seenBy.join(", ") })}
      </p>

      <form onSubmit={send} className="flex items-end gap-2">
        <textarea
          aria-label={t.placeholder}
          placeholder={t.placeholder}
          dir="auto"
          rows={2}
          maxLength={4000}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (Date.now() - lastTyped.current > TYPING_EVERY_MS) {
              lastTyped.current = Date.now();
              room.typing();
            }
          }}
          onKeyDown={(e) => {
            // Enter sends; composing an Arabic or Asian character must not.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          className="min-w-0 flex-1 resize-none rounded-lg border border-line bg-background px-3 py-2 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
        <Button type="submit" loading={sending} disabled={!draft.trim()}>
          {t.send}
        </Button>
      </form>
    </section>
  );
}
