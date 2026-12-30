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
import type { PictureEdit } from "@/lib/files/edit-picture";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { ImageGallery } from "./image-gallery";
import { MoveFiles, type LegRef } from "./move-files";
import { PiecesField } from "./pieces";
import { senderLine } from "./sender";
import { SharePictures } from "./share-pictures";
import { downloadFile } from "./download-file";
import { replacePicture } from "./replace-picture";
import { uploadFile } from "./upload";
import {
  FILE_TYPES,
  MAX_FILE_BYTES,
  formatSize,
  type Attachment,
  type FileTarget,
  type FilesDict,
} from "./types";

/** The files of one record: upload, open, edit, share with the customer and remove. */
export function Attachments({
  dict,
  lang,
  targetType,
  targetId,
  leg,
}: {
  dict: FilesDict & Pick<Dictionary, "master">;
  lang: string;
  targetType: FileTarget;
  targetId: string;
  /** Only the files of one flight of a ticket, shown inside that flight's own box. */
  leg?: {
    id: string;
    others: LegRef[];
    /** Changes when another flight's files moved here. */
    version: number;
    onMoved: () => void;
  };
}) {
  const t = dict.files;
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [previewing, setPreviewing] = useState<Attachment | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const { data, error } = useApiResource<Paginated<Attachment>>(
    `/attachments?targetType=${targetType}&targetId=${targetId}${leg ? `&ticketLegId=${leg.id}` : ""}&limit=50`,
    dict.errors,
    version + (leg?.version ?? 0),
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
    await uploadFile(targetType, targetId, file, t.uploadFailed, { ticketLegId: leg?.id });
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

  const remove = (f: Attachment) =>
    void act(() => authedApi(`/attachments/${f.id}`, { method: "DELETE" }));

  async function edit(f: Attachment, change: PictureEdit) {
    const edited = await replacePicture(f.id, change, t);
    reload();
    return edited.previewUrl!;
  }

  const actions = (f: Attachment) => (
    <>
      {targetType === "shipment" && f.previewUrl && (
        <PiecesField
          key={f.id}
          t={t}
          id={f.id}
          value={f.pieces}
          onSaved={reload}
          onFailed={(err) => setFailure(errorMessage(err, dict.errors))}
        />
      )}
      {targetType === "shipment" && (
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
      <RemoveButton
        words={dict.master}
        name={format(t.removeForGood, { name: f.fileName })}
        label={t.remove}
        onConfirm={() => remove(f)}
      />
    </>
  );

  const images = data?.items.filter((f) => f.previewUrl) ?? [];
  const documents = data?.items.filter((f) => !f.previewUrl) ?? [];

  const Heading = leg ? "h4" : "h2";

  return (
    <section
      className={cn(
        "flex flex-col gap-2 text-sm",
        leg ? "mt-3 border-t border-line pt-3" : "rounded-xl border border-line bg-background p-4",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading className="font-semibold">{t.title}</Heading>
        <div className="flex flex-wrap gap-2">
          {(targetType === "shipment" || targetType === "ticket") && images.length > 0 && (
            <SharePictures
              dict={dict}
              load={async () => ({ groups: [{ id: targetId, pictures: images }], total: 1 })}
              allPicked
            />
          )}
          {leg && leg.others.length > 0 && !!data?.items.length && (
            <MoveFiles dict={dict} files={data.items} legs={leg.others} onMoved={leg.onMoved} />
          )}
          <CameraButton
            words={t}
            onPhoto={(photo) => void add([photo])}
            size="icon"
            variant="outline"
            title={t.takePhoto}
            disabled={busy}
          >
            <Camera aria-hidden className="size-4" />
          </CameraButton>
          <Button
            size="icon"
            variant="outline"
            loading={busy}
            aria-label={t.add}
            title={t.add}
            onClick={() => input.current?.click()}
          >
            {!busy && <Paperclip aria-hidden className="size-4" />}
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
      {data?.items.length === 0 && <p className="text-muted">{t.none}</p>}

      {images.length > 0 && (
        <ImageGallery
          dict={dict}
          images={images}
          onDownload={open}
          actions={actions}
          onEdit={edit}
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
                className="block max-w-full truncate rounded text-start font-medium hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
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
