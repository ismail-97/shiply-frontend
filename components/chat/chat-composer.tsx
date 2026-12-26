"use client";

import { CornerUpLeft, FileText, Film, Music, Paperclip, SendHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { VoiceRecorder } from "./voice-recorder";
import { CameraButton } from "@/components/files/camera-button";
import { RemoveButton } from "@/components/ui/remove-button";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { formatSize } from "@/components/files/types";
import { authedApi } from "@/lib/auth/session";
import {
  CHAT_FILE_ACCEPT,
  MAX_CHAT_FILE_BYTES,
  MAX_FILES_PER_MESSAGE,
  chatFileType,
  uploadChatFile,
} from "@/lib/chat/files";
import type { ChatRef, Message } from "@/lib/chat/types";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

interface Picked {
  key: string;
  file: File;
  /** A local link, for showing a picked image. */
  preview: string | null;
}

function TypeIcon({ type }: { type: string }) {
  const Icon = type.startsWith("video/") ? Film : type.startsWith("audio/") ? Music : FileText;
  return <Icon aria-hidden className="size-5 shrink-0 text-muted" />;
}

/** Where a message is written: text, files, or both. */
export function ChatComposer({
  dict,
  lang,
  targetType,
  targetId,
  replyTo,
  onCancelReply,
  onTyping,
  onSent,
  onError,
}: ChatRef & {
  dict: Pick<Dictionary, "chat" | "errors" | "master">;
  lang: string;
  /** The message being answered, if any. */
  replyTo: Message | null;
  onCancelReply: () => void;
  onTyping: () => void;
  onSent: (message: Message) => void;
  onError: (message: string | null) => void;
}) {
  const t = dict.chat;
  const [draft, setDraft] = useState("");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const empty = !draft.trim() && picked.length === 0;

  // Choosing a message to answer puts the cursor in the box.
  const answering = replyTo?.id;
  useEffect(() => {
    if (answering) box.current?.focus();
  }, [answering]);

  const release = (files: Picked[]) =>
    files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));

  // Closing the chat drops whatever was picked but not sent.
  const latest = useRef(picked);
  useEffect(() => {
    latest.current = picked;
  }, [picked]);
  useEffect(() => () => release(latest.current), []);

  // The box is as tall as what is written, up to its maximum.
  useEffect(() => {
    const el = box.current!;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [draft]);

  function add(files: File[]) {
    let problem: string | null = null;
    const accepted: Picked[] = [];
    for (const file of files) {
      if (!chatFileType(file)) problem = format(t.badType, { name: file.name });
      else if (file.size === 0 || file.size > MAX_CHAT_FILE_BYTES)
        problem = format(t.tooBig, { name: file.name });
      else if (picked.length + accepted.length >= MAX_FILES_PER_MESSAGE)
        problem = format(t.tooMany, { count: MAX_FILES_PER_MESSAGE });
      else
        accepted.push({
          key: crypto.randomUUID(),
          file,
          preview: chatFileType(file)!.startsWith("image/") ? URL.createObjectURL(file) : null,
        });
    }
    setPicked((current) => [...current, ...accepted]);
    onError(problem);
  }

  function remove(item: Picked) {
    release([item]);
    setPicked((current) => current.filter((f) => f.key !== item.key));
  }

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (empty || sending) return;
    const body = draft.trim();
    const files = picked;
    setSending(true);
    try {
      const fileIds: string[] = [];
      for (const { file } of files)
        fileIds.push(await uploadChatFile({ targetType, targetId }, file, t.uploadFailed));
      const sent = await authedApi<Message>(`/${targetType}s/${targetId}/messages`, {
        body: { body, fileIds, replyToId: replyTo?.id },
      });
      onSent(sent);
      onError(null);
      // Keep what was typed or picked while the message was on its way.
      setDraft((typed) => (typed.trim() === body ? "" : typed));
      release(files);
      setPicked((current) => current.filter((f) => !files.includes(f)));
    } catch (err) {
      const local = err instanceof Error && err.message === t.uploadFailed;
      onError(local ? t.uploadFailed : errorMessage(err, dict.errors));
    }
    setSending(false);
  }

  return (
    <form onSubmit={send} className="flex flex-col gap-2">
      {replyTo && (
        <div className="flex items-center gap-2 rounded-lg border-s-2 border-accent bg-accent-soft py-1 ps-2 pe-1">
          <CornerUpLeft aria-hidden className="size-4 shrink-0 text-accent-text rtl:-scale-x-100" />
          {replyTo.files.find((f) => f.contentType.startsWith("image/") && f.previewUrl) && (
            <>
              {/* A signed, short-lived link: it cannot go through the image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  replyTo.files.find((f) => f.previewUrl && f.contentType.startsWith("image/"))!
                    .previewUrl!
                }
                alt=""
                className="size-9 shrink-0 rounded object-cover"
              />
            </>
          )}
          <span className="min-w-0 flex-1 text-xs">
            <bdi className="block truncate font-medium text-accent-text">
              {format(t.replyingTo, { name: replyTo.author.name })}
            </bdi>
            <bdi className="block truncate text-muted">{replyTo.body || t.quoteFiles}</bdi>
          </span>
          <button
            type="button"
            aria-label={t.cancelReply}
            title={t.cancelReply}
            onClick={onCancelReply}
            className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-black/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
      {picked.length > 0 && (
        <ul className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
          {picked.map((f) => (
            <li
              key={f.key}
              className="flex items-center gap-2 rounded-lg border border-line bg-surface py-1 ps-2 pe-1"
            >
              {f.preview ? (
                // A local link to the picked file, which the image optimizer cannot read.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.preview} alt="" className="size-9 rounded object-cover" />
              ) : (
                <TypeIcon type={chatFileType(f.file)!} />
              )}
              <span className="min-w-0">
                <bdi className="block max-w-40 truncate text-xs font-medium">{f.file.name}</bdi>
                <span className="block text-[11px] text-muted">
                  {formatSize(f.file.size, lang)}
                </span>
              </span>
              <RemoveButton
                words={dict.master}
                label={format(t.removeFile, { name: f.file.name })}
                name={f.file.name}
                disabled={sending}
                onConfirm={() => remove(f)}
              />
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        {/* The icons sit inside the field, so the words keep the width. */}
        <div
          className={cn(
            "flex min-h-10 min-w-0 flex-1 items-end rounded-lg bg-background ring-1 ring-line ring-inset focus-within:ring-2 focus-within:ring-accent",
            recording && "hidden",
          )}
        >
          <textarea
            ref={box}
            aria-label={t.placeholder}
            placeholder={t.placeholder}
            dir="auto"
            rows={1}
            maxLength={4000}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              onTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && replyTo) {
                e.stopPropagation();
                onCancelReply();
              }
              // Enter sends; composing an Arabic or Asian character must not.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send();
              }
            }}
            className="max-h-[30dvh] min-h-10 min-w-0 flex-1 resize-none rounded-lg bg-transparent px-3 py-[9px] leading-5 outline-none"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t.attach}
            title={t.attach}
            className={
              "mb-0.5 size-9 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text"
            }
            onClick={() => input.current?.click()}
          >
            <Paperclip aria-hidden className="size-5" />
          </Button>
          {/* As in WhatsApp, the camera makes way once there are words. */}
          {!draft.trim() && (
            <CameraButton
              words={t}
              onPhoto={(photo) => add([photo])}
              variant="ghost"
              size="icon"
              aria-label={t.takePhoto}
              title={t.takePhoto}
              className={
                "mb-0.5 me-0.5 size-9 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text"
              }
            />
          )}
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={CHAT_FILE_ACCEPT}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            add(files);
          }}
        />
        {/* Nothing to send yet: the microphone. Something to send: the arrow. As in WhatsApp. */}
        {empty || recording ? (
          <VoiceRecorder
            words={t}
            disabled={sending}
            onRecorded={(voice) => add([voice])}
            onActive={setRecording}
            onError={onError}
          />
        ) : (
          <Button
            type="submit"
            size="icon"
            loading={sending}
            aria-label={t.send}
            title={t.send}
            className="size-10 shrink-0 rounded-full"
          >
            <SendHorizontal aria-hidden className="size-5 rtl:-scale-x-100" />
          </Button>
        )}
      </div>
    </form>
  );
}
