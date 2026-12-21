"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { Check, FileText, Loader2, Upload } from "lucide-react";
import { useState, type ReactNode } from "react";
import { uploadFile } from "@/components/files/upload";
import { Button } from "@/components/ui/button";
import { authedApi } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { NOBODY } from "./senders";
import type { FileDraft, MessageDraft, Senders, SharedDict } from "./types";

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
  return (
    <Question title={dict.files.title}>
      <div className="grid gap-3 sm:grid-cols-3">
        {files.map((f) => (
          <label key={f.name} className="flex flex-col gap-2 text-sm">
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
            <span className="flex items-center gap-2 break-all">
              <input
                type="checkbox"
                checked={f.keep}
                className="accent-accent"
                onChange={(e) =>
                  onChange(
                    files.map((x) => (x.name === f.name ? { ...x, keep: e.target.checked } : x)),
                  )
                }
              />
              {f.name}
            </span>
          </label>
        ))}
      </div>
    </Question>
  );
}

export function ChatReview({
  dict,
  messages,
  names,
  onChange,
}: {
  dict: SharedDict;
  messages: MessageDraft[];
  /** The matched account of a sender, where there is one. */
  names: Record<string, string | undefined>;
  onChange: (messages: MessageDraft[]) => void;
}) {
  return (
    <Question title={format(dict.importer.chat, { count: messages.length })}>
      <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {messages.map((m) => (
          <li key={m.key} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">
                {names[m.author] ? `${m.author} → ${names[m.author]}` : m.author} ·{" "}
                <span dir="ltr">{m.sentAt.replace("T", " ")}</span>
              </p>
              <textarea
                dir="auto"
                aria-label={`${m.author} ${m.sentAt}`}
                rows={Math.min(m.body.split("\n").length, 6)}
                maxLength={4000}
                value={m.body}
                onChange={(e) =>
                  onChange(
                    messages.map((x) => (x.key === m.key ? { ...x, body: e.target.value } : x)),
                  )
                }
                className="w-full resize-none rounded-lg border border-line bg-background px-3 py-2 text-sm"
              />
            </div>
            <RemoveButton
              words={dict.master}
              label={dict.master.remove}
              onConfirm={() => onChange(messages.filter((x) => x.key !== m.key))}
            />
          </li>
        ))}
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
  for (const file of files.filter((f) => f.keep && !uploaded.includes(f.name))) {
    await uploadFile(targetType, targetId, toFile(file), uploadFailed);
    uploaded.push(file.name);
  }
}

export async function importChat(
  path: string,
  messages: MessageDraft[],
  senders: Senders,
): Promise<void> {
  const kept = messages.filter((m) => m.body.trim());
  if (!kept.length) return;
  await authedApi(`${path}/messages/import`, {
    body: {
      messages: kept.map((m) => ({
        author: m.author,
        ...(senders[m.author] !== NOBODY && { userId: senders[m.author] }),
        body: m.body,
        // The export has no time zone, so its times are read as this computer's.
        sentAt: new Date(m.sentAt).toISOString(),
      })),
    },
  });
}
