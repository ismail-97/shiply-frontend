"use client";

import { FileText, Paperclip } from "lucide-react";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { ImagePreview } from "./image-preview";
import { openFile } from "./open-file";
import {
  FILE_TYPES,
  MAX_FILE_BYTES,
  formatSize,
  type Attachment,
  type FileTarget,
  type FilesDict,
} from "./types";

/** The files of one record: upload, open, share with the customer, remove and restore. */
export function Attachments({
  dict,
  lang,
  targetType,
  targetId,
}: {
  dict: FilesDict;
  lang: string;
  targetType: FileTarget;
  targetId: string;
}) {
  const t = dict.files;
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { data, error } = useApiResource<Paginated<Attachment>>(
    `/attachments?targetType=${targetType}&targetId=${targetId}&limit=50` +
      `&archived=${removed ? "archived" : "active"}`,
    dict.errors,
    version,
  );
  const reload = () => setVersion((v) => v + 1);

  async function act(work: () => Promise<unknown>) {
    setFailure(null);
    try {
      await work();
    } catch (err) {
      setFailure(errorMessage(err, dict.errors));
    }
    reload();
  }

  async function upload(file: File) {
    if (!FILE_TYPES.includes(file.type)) throw new Error(t.badType);
    if (file.size > MAX_FILE_BYTES || file.size === 0) throw new Error(t.badSize);
    const { id, uploadUrl } = await authedApi<{ id: string; uploadUrl: string }>("/attachments", {
      body: {
        targetType,
        targetId,
        fileName: file.name.slice(-200),
        contentType: file.type,
        size: file.size,
      },
    });
    const sent = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    }).catch(() => null);
    if (!sent?.ok) throw new Error(t.uploadFailed);
    await authedApi(`/attachments/${id}/complete`, { method: "POST" });
  }

  async function add(files: File[]) {
    setBusy(true);
    setFailure(null);
    for (const file of files) {
      try {
        await upload(file);
      } catch (err) {
        const local = [t.badType, t.badSize, t.uploadFailed];
        const reason =
          err instanceof Error && local.includes(err.message)
            ? err.message
            : errorMessage(err, dict.errors);
        setFailure(`${file.name}: ${reason}`);
      }
      reload();
    }
    setBusy(false);
  }

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-line bg-background p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t.title}</h2>
        <Button size="sm" variant="outline" loading={busy} onClick={() => input.current?.click()}>
          <Paperclip aria-hidden className="size-4" />
          {t.add}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={FILE_TYPES.join(",")}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void add(files);
          }}
        />
      </div>
      <p className="text-xs text-muted">{t.hint}</p>
      {(failure ?? error) && <Alert>{failure ?? error}</Alert>}
      {data?.items.length === 0 && <p className="text-muted">{removed ? t.noneRemoved : t.none}</p>}

      <ul className="divide-y divide-line">
        {data?.items.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            {f.previewUrl ? (
              <div className="basis-full">
                <ImagePreview
                  url={f.previewUrl}
                  name={f.fileName}
                  onOpen={() => void act(() => openFile(`/attachments/${f.id}/url`))}
                />
              </div>
            ) : (
              <FileText aria-hidden className="size-5 shrink-0 text-muted" />
            )}
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => void act(() => openFile(`/attachments/${f.id}/url`))}
                title={format(t.open, { name: f.fileName })}
                className={cn(
                  "block max-w-full truncate rounded text-start font-medium hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent",
                  f.archivedAt && "text-muted",
                )}
              >
                <bdi>{f.fileName}</bdi>
              </button>
              <p className="text-xs text-muted">
                {formatSize(f.size, lang)} · {f.createdBy}
              </p>
            </div>
            {targetType === "shipment" && !f.archivedAt && (
              <label className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={f.shared}
                  onChange={(e) => {
                    const shared = e.target.checked;
                    void act(() =>
                      authedApi(`/attachments/${f.id}`, { method: "PATCH", body: { shared } }),
                    );
                  }}
                />
                {t.shared}
              </label>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                void act(() =>
                  authedApi(`/attachments/${f.id}/${f.archivedAt ? "unarchive" : "archive"}`, {
                    method: "POST",
                  }),
                )
              }
            >
              {f.archivedAt ? t.restore : t.remove}
            </Button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setRemoved((v) => !v)}
        className="self-start rounded text-xs text-muted underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {removed ? t.showCurrent : t.showRemoved}
      </button>
    </section>
  );
}
