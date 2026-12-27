"use client";

import { formatLocalTime } from "@/lib/dates";
import { useLang } from "@/hooks/use-lang";
import { RemoveButton } from "@/components/ui/remove-button";
import {
  Check,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  FileText,
  Loader2,
  Paperclip,
  Upload,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { ReplyPicker } from "@/components/chat/reply-picker";
import { uploadFile } from "@/components/files/upload";
import { Button } from "@/components/ui/button";
import { authedApi } from "@/lib/auth/session";
import { uploadChatFile } from "@/lib/chat/files";
import type { ChatRef } from "@/lib/chat/types";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { canGoToChat, chatFiles, isShown } from "./files";
import { NOBODY } from "./senders";
import type { Destination, FileDraft, MessageDraft, Senders, SharedDict } from "./types";

export function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-background p-4 shadow-xs">
      {/* Floated so that the heading sits inside the card, not across its border. */}
      <legend className="float-start mb-3 flex w-full items-center gap-2 text-sm font-semibold">
        <span aria-hidden className="h-4 w-1 rounded-full bg-accent" />
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function Choice({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: [string, ReactNode][];
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 text-sm">
      {options.map(([key, label]) => (
        <label
          key={key}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-line px-3.5 py-1.5 transition-colors hover:border-accent/50 has-checked:border-accent has-checked:bg-accent-soft has-checked:font-medium has-checked:text-accent-text"
        >
          <input
            type="radio"
            name={name}
            checked={value === key}
            onChange={() => onChange(key)}
            className="accent-accent"
          />
          <span dir="auto">{label}</span>
        </label>
      ))}
    </div>
  );
}

export function UploadBox({
  dict,
  busy,
  disabled,
  onFile,
}: {
  dict: SharedDict;
  busy: boolean;
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  const t = dict.importer;
  const [over, setOver] = useState(false);
  const off = busy || disabled;
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file && !off) onFile(file);
      }}
      className={cn(
        "mb-4 flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-background px-6 py-12 text-center transition-colors",
        "hover:border-accent hover:bg-accent-soft/40 focus-within:border-accent",
        over && "border-accent bg-accent-soft",
        off && "cursor-wait opacity-80",
      )}
    >
      <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent-text">
        {busy ? (
          <Loader2 aria-hidden className="size-7 animate-spin" />
        ) : (
          <Upload aria-hidden className="size-7" />
        )}
      </span>
      <span aria-live="polite" className="font-semibold">
        {busy ? t.reading : t.drop}
      </span>
      <span className="text-sm text-muted">{t.pick}</span>
      <input
        type="file"
        accept=".zip,application/zip"
        disabled={off}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

/** Stays at the bottom of the window while the questions scroll. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-background px-4 py-3 sm:-mx-5 sm:px-5">
      {children}
    </div>
  );
}

export function Done({
  dict,
  closeLabel,
  onAnother,
  onClose,
}: {
  dict: SharedDict;
  closeLabel: string;
  onAnother: () => void;
  onClose: () => void;
}) {
  const t = dict.importer;
  return (
    <div className="mb-4 flex flex-col items-center gap-4 rounded-2xl border border-line bg-background px-6 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-pay-paid-bg text-pay-paid-fg">
        <Check aria-hidden className="size-8" />
      </span>
      <p className="text-lg font-semibold">{t.done}</p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onAnother}>
          {t.another}
        </Button>
        <Button onClick={onClose}>{closeLabel}</Button>
      </div>
    </div>
  );
}

export function FilesReview({
  dict,
  files,
  onChange,
}: {
  dict: SharedDict;
  files: FileDraft[];
  onChange: (files: FileDraft[]) => void;
}) {
  const t = dict.importer;
  const lang = useLang();
  const set = (name: string, destination: Destination) =>
    onChange(files.map((x) => (x.name === name ? { ...x, destination } : x)));
  return (
    <Question title={dict.files.title}>
      <div className="grid gap-3 sm:grid-cols-3">
        {files.map((f) => (
          <div key={f.name} className="flex flex-col gap-2 text-sm">
            {f.contentType.startsWith("image/") ? (
              // The bytes are already here: there is no address for the image optimiser to fetch.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:${f.contentType};base64,${f.data}`}
                alt={f.name}
                className="h-40 w-full rounded-lg border border-line object-contain"
              />
            ) : (
              <span className="flex h-40 items-center justify-center rounded-lg border border-line">
                <FileText aria-hidden className="size-8 text-muted" />
              </span>
            )}
            <span className="font-medium break-all">{f.name}</span>
            {f.author && f.sentAt && (
              <span className="-mt-1 text-xs text-muted">
                {format(t.sentBy, { name: f.author, time: formatLocalTime(f.sentAt, lang) })}
              </span>
            )}
            <select
              aria-label={format(t.fileGoesTo, { name: f.name })}
              value={f.destination}
              onChange={(e) => set(f.name, e.target.value as Destination)}
              className="h-9 rounded-lg border border-line bg-background px-2 text-sm"
            >
              <option value="files">{t.toFiles}</option>
              {canGoToChat(f) && <option value="chat">{t.toChat}</option>}
              <option value="skip">{t.toSkip}</option>
            </select>
            {!canGoToChat(f) && (
              <span className="-mt-1 text-xs text-muted">
                {f.author ? t.chatTooBig : t.chatNeedsSender}
              </span>
            )}
          </div>
        ))}
      </div>
    </Question>
  );
}

/** The picture a file message carries, to show in place of its name. */
function thumb(m: MessageDraft, files: FileDraft[]): string | undefined {
  const f = m.file ? files.find((x) => x.name === m.file) : undefined;
  return f?.contentType.startsWith("image/") ? `data:${f.contentType};base64,${f.data}` : undefined;
}

export function ChatReview({
  dict,
  messages: all,
  files,
  names,
  onChange,
}: {
  dict: SharedDict;
  messages: MessageDraft[];
  files: FileDraft[];
  /** The matched account of a sender, where there is one. */
  names: Record<string, string | undefined>;
  onChange: (messages: MessageDraft[]) => void;
}) {
  const t = dict.importer;
  const lang = useLang();
  const [cleared, setCleared] = useState(0);
  // A file that stays in the files section has no message here.
  const messages = all.filter((m) => isShown(m, files));
  const byKey = new Map(messages.map((m) => [m.key, m]));
  const setReply = (key: string, replyToKey: string | undefined) =>
    onChange(all.map((x) => (x.key === key ? { ...x, replyToKey } : x)));

  // A reply cannot outlive the message it answers.
  function remove(key: string) {
    setCleared(messages.filter((x) => x.replyToKey === key).length);
    onChange(
      all
        .filter((x) => x.key !== key)
        .map((x) => (x.replyToKey === key ? { ...x, replyToKey: undefined } : x)),
    );
  }

  // The export only has minutes, so what was said within one can be put in the right order.
  // A reply must still come after the message it answers.
  function move(key: string, by: -1 | 1) {
    const at = messages.findIndex((x) => x.key === key);
    const other = messages[at + by];
    if (!other || other.sentAt !== messages[at].sentAt) return;
    const next = [...all];
    const i = next.findIndex((x) => x.key === key);
    const j = next.findIndex((x) => x.key === other.key);
    [next[i], next[j]] = [next[j], next[i]];
    const place = new Map(next.map((x, index) => [x.key, index]));
    const broken = next.filter(
      (x) =>
        x.replyToKey !== undefined && (place.get(x.replyToKey) ?? Infinity) > place.get(x.key)!,
    );
    setCleared(broken.length);
    onChange(next.map((x) => (broken.includes(x) ? { ...x, replyToKey: undefined } : x)));
  }
  const sameTime = (a?: MessageDraft, b?: MessageDraft) => !!a && !!b && a.sentAt === b.sentAt;
  const anyTies = messages.some((m, i) => sameTime(m, messages[i + 1]));

  return (
    <Question title={format(t.chat, { count: messages.length })}>
      <p className="-mt-1 text-xs text-muted">
        {t.repliesHint}
        {anyTies && ` ${t.orderHint}`}
      </p>
      {cleared > 0 && (
        <p role="status" className="text-xs text-muted">
          {format(t.repliesCleared, { count: cleared })}
        </p>
      )}
      <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {messages.map((m, index) => {
          const answered = m.replyToKey ? byKey.get(m.replyToKey) : undefined;
          // Nearest first: the answer is usually just above.
          const earlier = messages
            .slice(0, index)
            .reverse()
            .map((x) => ({
              id: x.key,
              author: x.author,
              when: formatLocalTime(x.sentAt, lang),
              body: x.body || x.file || "",
            }));
          return (
            <li key={m.key} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  {names[m.author] ? `${m.author} → ${names[m.author]}` : m.author} ·{" "}
                  {formatLocalTime(m.sentAt, lang)}
                </p>
                {answered ? (
                  <div className="my-1 flex items-start gap-1 rounded-md border-s-2 border-accent bg-surface px-2 py-1 text-xs">
                    {thumb(answered, files) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb(answered, files)}
                        alt=""
                        className="size-9 shrink-0 rounded object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <bdi className="block truncate font-medium text-accent-text">
                        {answered.author}
                      </bdi>
                      <bdi className="line-clamp-2 break-words text-muted">
                        {answered.body || answered.file}
                      </bdi>
                    </div>
                    <button
                      type="button"
                      aria-label={t.replyRemove}
                      title={t.replyRemove}
                      onClick={() => setReply(m.key, undefined)}
                      className="grid size-6 shrink-0 place-items-center rounded-md text-muted hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <X aria-hidden className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  index > 0 && (
                    <div className="my-1 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReply(m.key, messages[index - 1].key)}
                        className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-accent/50 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <CornerUpLeft aria-hidden className="size-3 rtl:-scale-x-100" />
                        {t.replyAbove}
                      </button>
                      <ReplyPicker
                        candidates={earlier}
                        words={{ search: t.replySearch, empty: t.replyEmpty }}
                        onPick={(key) => setReply(m.key, key)}
                        trigger={
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:border-accent/50 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            {t.replyTo}
                          </button>
                        }
                      />
                    </div>
                  )
                )}
                {m.file && (
                  <p className="mb-1 inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-xs">
                    <Paperclip aria-hidden className="size-3" />
                    <bdi>{m.file}</bdi>
                  </p>
                )}
                <textarea
                  dir="auto"
                  aria-label={`${m.author} ${formatLocalTime(m.sentAt, lang)}`}
                  rows={Math.min(m.body.split("\n").length, 6)}
                  maxLength={4000}
                  value={m.body}
                  onChange={(e) =>
                    onChange(all.map((x) => (x.key === m.key ? { ...x, body: e.target.value } : x)))
                  }
                  className="w-full resize-none rounded-lg border border-line bg-background px-3 py-2 text-sm"
                />
              </div>
              {(sameTime(m, messages[index - 1]) || sameTime(m, messages[index + 1])) && (
                <div className="flex flex-col">
                  {(
                    [
                      [-1, ChevronUp, t.moveUp],
                      [1, ChevronDown, t.moveDown],
                    ] as const
                  ).map(([by, Icon, label]) => (
                    <button
                      key={by}
                      type="button"
                      aria-label={label}
                      title={label}
                      disabled={!sameTime(m, messages[index + by])}
                      onClick={() => move(m.key, by)}
                      className="grid size-6 place-items-center rounded-md text-muted hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <Icon aria-hidden className="size-4" />
                    </button>
                  ))}
                </div>
              )}
              <RemoveButton
                words={dict.master}
                label={dict.master.remove}
                onConfirm={() => remove(m.key)}
              />
            </li>
          );
        })}
      </ul>
    </Question>
  );
}

const toFile = (f: FileDraft) =>
  new File([Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0))], f.name, {
    type: f.contentType,
  });

/** Uploads the kept files that are not there yet, noting each one as it arrives. */
export async function uploadKept(
  targetType: "ticket" | "shipment",
  targetId: string,
  files: FileDraft[],
  uploaded: string[],
  uploadFailed: string,
): Promise<void> {
  for (const file of files.filter((f) => !uploaded.includes(f.name))) {
    const sent =
      file.author && file.sentAt
        ? { sentBy: file.author, sentAt: new Date(file.sentAt).toISOString() }
        : undefined;
    await uploadFile(targetType, targetId, toFile(file), uploadFailed, sent);
    uploaded.push(file.name);
  }
}

/** The chat goes in after its files: each file that is a message is uploaded to the chat first. */
export async function importChat(
  chat: ChatRef,
  { messages, files, senders }: { messages: MessageDraft[]; files: FileDraft[]; senders: Senders },
  uploaded: Record<string, string>,
  uploadFailed: string,
): Promise<void> {
  const toChat = new Map(chatFiles(messages, files).map((f) => [f.name, f]));
  const kept = messages.filter((m) => (m.file ? toChat.has(m.file) : m.body.trim()));
  if (!kept.length) return;
  for (const m of kept) {
    if (m.file && !uploaded[m.file]) {
      uploaded[m.file] = await uploadChatFile(chat, toFile(toChat.get(m.file)!), uploadFailed);
    }
  }
  const position = new Map(kept.map((m, index) => [m.key, index]));
  await authedApi(`/${chat.targetType}s/${chat.targetId}/messages/import`, {
    body: {
      messages: kept.map((m) => ({
        author: m.author,
        ...(senders[m.author] !== NOBODY && { userId: senders[m.author] }),
        body: m.body,
        ...(m.file && { fileIds: [uploaded[m.file]] }),
        // The export has no time zone, so its times are read as this computer's.
        sentAt: new Date(m.sentAt).toISOString(),
        // A reply whose message was emptied has nothing left to point at.
        ...(m.replyToKey !== undefined &&
          position.has(m.replyToKey) && { replyTo: position.get(m.replyToKey) }),
      })),
    },
  });
}
