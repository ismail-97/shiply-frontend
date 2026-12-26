"use client";

import type { Dictionary } from "@/app/[lang]/dictionaries";

import { RemoveButton } from "@/components/ui/remove-button";
import { Camera, FileText, Paperclip } from "lucide-react";
import { useRef, useState } from "react";
import { CameraButton } from "./camera-button";
import { PdfActions, PdfPreview, isPdf } from "./pdf-preview";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { ImageGallery } from "./image-gallery";
import { PiecesField } from "./pieces";
import { senderLine } from "./sender";
import { downloadFile } from "./download-file";
import { uploadFile } from "./upload";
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
  dict: FilesDict & Pick<Dictionary, "master">;
  lang: string;
  targetType: FileTarget;
  targetId: string;
}) {
  const t = dict.files;
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState<Attachment | null>(null);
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
    await uploadFile(targetType, targetId, file, t.uploadFailed);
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

  const open = (f: Attachment) => void act(() => downloadFile(`/attachments/${f.id}/url`));

  const setArchived = (f: Attachment, archived: boolean) =>
    void act(() =>
      authedApi(`/attachments/${f.id}/${archived ? "archive" : "unarchive"}`, { method: "POST" }),
    );

  const actions = (f: Attachment) => (
    <>
      {targetType === "shipment" && f.previewUrl && !f.archivedAt && (
        <PiecesField
          key={f.id}
          t={t}
          id={f.id}
          value={f.pieces}
          onSaved={reload}
          onFailed={(err) => setFailure(errorMessage(err, dict.errors))}
        />
      )}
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
      {f.archivedAt ? (
        <Button size="sm" variant="ghost" onClick={() => setArchived(f, false)}>
          {t.restore}
        </Button>
      ) : (
        <RemoveButton
          words={dict.master}
          name={f.fileName}
          label={t.remove}
          onConfirm={() => setArchived(f, true)}
        />
      )}
    </>
  );

  const images = data?.items.filter((f) => f.previewUrl) ?? [];
  const documents = data?.items.filter((f) => !f.previewUrl) ?? [];

  return (
    <section className="flex flex-col gap-2 rounded-xl border border-line bg-background p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t.title}</h2>
        <div className="flex flex-wrap gap-2">
          <CameraButton
            words={t}
            onPhoto={(photo) => void add([photo])}
            size="sm"
            variant="outline"
            disabled={busy}
          >
            <Camera aria-hidden className="size-4" />
            {t.takePhoto}
          </CameraButton>
          <Button size="sm" variant="outline" loading={busy} onClick={() => input.current?.click()}>
            <Paperclip aria-hidden className="size-4" />
            {t.add}
          </Button>
        </div>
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

      {images.length > 0 && (
        <ImageGallery
          dict={dict}
          images={images}
          onDownload={open}
          actions={actions}
          caption={(f) => senderLine(f, dict, lang)}
        />
      )}

      <ul className="divide-y divide-line">
        {documents.map((f) => (
          <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <FileText aria-hidden className="size-5 shrink-0 text-muted" />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => (isPdf(f.contentType) ? setPreviewing(f) : open(f))}
                title={format(isPdf(f.contentType) ? t.previewNamed : t.downloadNamed, {
                  name: f.fileName,
                })}
                className={cn(
                  "block max-w-full truncate rounded text-start font-medium hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent",
                  f.archivedAt && "text-muted",
                )}
              >
                <bdi>{f.fileName}</bdi>
              </button>
              <p className="text-xs text-muted">
                {formatSize(f.size, lang)} · {senderLine(f, dict, lang) || f.createdBy}
              </p>
            </div>
            {isPdf(f.contentType) && (
              <PdfActions
                dict={dict}
                name={f.fileName}
                onPreview={() => setPreviewing(f)}
                onDownload={() => open(f)}
              />
            )}
            {actions(f)}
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
      {previewing && (
        <PdfPreview
          dict={dict}
          name={previewing.fileName}
          urlPath={`/attachments/${previewing.id}/url`}
          onDownload={() => open(previewing)}
          onClose={() => setPreviewing(null)}
        />
      )}
    </section>
  );
}
