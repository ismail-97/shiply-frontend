"use client";

import { CornerUpLeft, Images, Link2, StickyNote } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ChatComposer } from "./chat-composer";
import { MessageFiles } from "./message-files";
import { ReplyPicker } from "./reply-picker";
import { useSwipeReply } from "./use-swipe-reply";
import { canImport } from "@/components/travel/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/components/files/download-file";
import { ImageGallery } from "@/components/files/image-gallery";
import { senderLine } from "@/components/files/sender";
import type { Attachment } from "@/components/files/types";
import type { Paginated } from "@/lib/pagination";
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
const ACTION =
  "grid size-6 place-items-center rounded-md text-muted transition-opacity hover:bg-accent-soft hover:text-accent-text focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:opacity-100";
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
  // Like the import itself, fixing an imported chat's replies is for owners and admins.
  const fixesImports = session.status === "authenticated" && canImport(session.session.role);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reads, setReads] = useState<ReadState[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [pictures, setPictures] = useState<Attachment[]>([]);
  const [picturesOpen, setPicturesOpen] = useState(false);
  const [noPictures, setNoPictures] = useState(false);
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
  useRealtime("note:changed", (n) => {
    if (elsewhere(n)) return;
    if (n.isNote) drop(n.messageId);
    // Every page shifts by one, in either direction.
    for (let p = 1; p <= page; p++) void load(p);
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

  // The pictures of the record's files, to step through without leaving the conversation.
  function openPictures() {
    authedApi<Paginated<Attachment>>(
      `/attachments?targetType=${targetType}&targetId=${targetId}&limit=50`,
    )
      .then((res) => {
        const images = res.items.filter((f) => f.previewUrl);
        setPictures(images);
        setNoPictures(images.length === 0);
        setPicturesOpen(images.length > 0);
      })
      .catch(fail);
  }

  function drop(id: string) {
    setMessages((current) => current.filter((m) => m.id !== id));
    setReplyTo((current) => (current?.id === id ? null : current));
  }

  function moveToNotes(messageId: string) {
    authedApi(`/${targetType}s/${targetId}/notes/from-chat`, { body: { messageId } })
      .then(() => {
        drop(messageId);
        setError(null);
        toast.success(t.movedToNotes);
      })
      .catch(fail);
  }

  // Links an imported message to the earlier one it answers, or clears the link.
  function linkReply(id: string, replyToId: string | null) {
    authedApi<Message>(`${path}/${id}/reply`, { method: "PATCH", body: { replyToId } })
      .then((updated) => {
        setMessages((current) => merge(current, [updated]));
        setError(null);
      })
      .catch(fail);
  }

  // On a phone, sliding a message answers it; there is no reply button to tap.
  const swipe = useSwipeReply((id) => {
    const answered = messages.find((m) => m.id === id);
    if (answered) setReplyTo(answered);
  });

  // A quote leads to the message it answers, which flashes once so the eye finds it.
  function jumpTo(id: string) {
    const el = list.current?.querySelector<HTMLElement>(`[data-message="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.animate([{ boxShadow: "0 0 0 2px var(--accent)" }, { boxShadow: "0 0 0 2px transparent" }], {
      duration: 1400,
    });
  }

  const last = messages.at(-1);
  const seenBy =
    last && mine(last)
      ? reads.filter((r) => r.userId !== me && r.lastReadAt >= last.createdAt).map((r) => r.name)
      : [];

  return (
    <section aria-label={t.title} className="flex h-[78dvh] flex-col gap-1.5 text-sm">
      {error && <Alert>{error}</Alert>}

      <div className="flex items-center justify-end gap-2">
        {noPictures && <p className="text-xs text-muted">{t.noPictures}</p>}
        <Button size="sm" variant="ghost" onClick={openPictures}>
          <Images aria-hidden className="size-4" />
          {t.pictures}
        </Button>
      </div>
      <ImageGallery
        dict={dict}
        images={pictures}
        carouselOnly
        open={picturesOpen}
        onOpenChange={setPicturesOpen}
        onDownload={(f) => void downloadFile(`/attachments/${f.id}/url`).catch(fail)}
        caption={(f) => senderLine(f, dict, lang)}
      />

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
                data-message={m.id}
                {...swipe(m.id)}
                className={cn(
                  "group relative max-w-[85%] shrink-0 touch-pan-y rounded-xl px-3 py-2",
                  mine(m) ? "self-end bg-accent-soft" : "self-start bg-background shadow-xs",
                )}
              >
                <span
                  data-swipe-hint
                  aria-hidden
                  className="pointer-events-none absolute end-full top-1/2 me-2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-accent-soft text-accent-text opacity-0"
                >
                  <CornerUpLeft className="size-4 rtl:-scale-x-100" />
                </span>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-muted">{m.author.name}</p>
                  <div className="-me-1 flex">
                    {fixesImports && m.imported && i > 0 && (
                      <ReplyPicker
                        candidates={messages
                          .slice(0, i)
                          .reverse()
                          .map((x) => ({
                            id: x.id,
                            author: x.author.name,
                            when: `${formatDay(x.createdAt, lang)} ${formatTime(x.createdAt, lang)}`,
                            body: x.body || t.quoteFiles,
                          }))}
                        words={{
                          search: t.replySearch,
                          empty: t.replyEmpty,
                          clear: t.replyRemove,
                        }}
                        onPick={(id) => linkReply(m.id, id)}
                        onClear={m.replyTo ? () => linkReply(m.id, null) : undefined}
                        trigger={
                          <button
                            type="button"
                            aria-label={m.replyTo ? t.changeReply : t.linkReply}
                            title={m.replyTo ? t.changeReply : t.linkReply}
                            className={cn(
                              ACTION,
                              !m.replyTo && "opacity-0 group-hover:opacity-100",
                            )}
                          >
                            <Link2 aria-hidden className="size-3.5" />
                          </button>
                        }
                      />
                    )}
                    <button
                      type="button"
                      aria-label={t.toNotes}
                      title={t.toNotes}
                      onClick={() => moveToNotes(m.id)}
                      className={cn(ACTION, "opacity-0 group-hover:opacity-100")}
                    >
                      <StickyNote aria-hidden className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={format(t.replyTo, { name: m.author.name })}
                      title={t.reply}
                      onClick={() => setReplyTo(m)}
                      className={cn(
                        ACTION,
                        "opacity-0 group-hover:opacity-100 pointer-coarse:hidden",
                      )}
                    >
                      <CornerUpLeft aria-hidden className="size-3.5 rtl:-scale-x-100" />
                    </button>
                  </div>
                </div>
                {m.replyTo && (
                  <button
                    type="button"
                    aria-label={t.jumpToOriginal}
                    onClick={() => jumpTo(m.replyTo!.id)}
                    className="my-1 block w-full rounded-md border-s-2 border-accent bg-black/5 px-2 py-1 text-start text-xs hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-accent dark:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      {m.replyTo.thumbnail && (
                        <>
                          {/* A signed, short-lived link: it cannot go through the image optimizer. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={m.replyTo.thumbnail}
                            alt=""
                            className="size-10 shrink-0 rounded object-cover"
                          />
                        </>
                      )}
                      <span className="min-w-0 flex-1">
                        <bdi className="block truncate font-medium text-accent-text">
                          {m.replyTo.author}
                        </bdi>
                        <bdi className="line-clamp-2 break-words text-muted">
                          {m.replyTo.body || t.quoteFiles}
                        </bdi>
                      </span>
                    </span>
                  </button>
                )}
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
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        onSent={(sent) => {
          setMessages((current) => merge(current, [sent]));
          setReplyTo(null);
        }}
        onError={setError}
      />
    </section>
  );
}
