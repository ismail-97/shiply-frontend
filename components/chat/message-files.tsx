"use client";

import { Download, Eye, FileText } from "lucide-react";
import { useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { DownloadButton } from "@/components/files/download-button";
import { ImageGallery } from "@/components/files/image-gallery";
import { downloadFile } from "@/components/files/download-file";
import { PdfPreview, isPdf } from "@/components/files/pdf-preview";
import { formatSize } from "@/components/files/types";
import type { ChatFile } from "@/lib/chat/types";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";

/** A video or sound keeps its first link: a new one on reload would restart it. */
function Player({ file }: { file: ChatFile }) {
  const [src] = useState(file.previewUrl!);
  return file.contentType.startsWith("video/") ? (
    <video
      src={src}
      controls
      controlsList="nodownload"
      preload="metadata"
      aria-label={file.fileName}
      className="h-48 w-72 max-w-full rounded-lg bg-black"
    />
  ) : (
    <audio
      src={src}
      controls
      controlsList="nodownload"
      preload="metadata"
      aria-label={file.fileName}
      className="max-w-full"
    />
  );
}

/** What a message carries: pictures as thumbnails, players, and the rest to download. */
export function MessageFiles({
  dict,
  lang,
  files,
  sentAt,
  onError,
}: {
  dict: Pick<Dictionary, "files" | "errors">;
  lang: string;
  files: ChatFile[];
  sentAt: string;
  onError: (message: string) => void;
}) {
  const [previewing, setPreviewing] = useState<ChatFile | null>(null);
  const open = (f: ChatFile) =>
    void downloadFile(`/chat-files/${f.id}/url`).catch((err) =>
      onError(errorMessage(err, dict.errors)),
    );
  const images = files
    .filter((f) => f.contentType.startsWith("image/"))
    .map((f) => ({ ...f, createdAt: sentAt }));

  return (
    <div className="flex flex-col gap-2 py-1">
      {images.length > 0 && <ImageGallery dict={dict} images={images} onDownload={open} full />}
      {files
        .filter((f) => /^(video|audio)\//.test(f.contentType))
        .map((f) => (
          <div key={f.id} className="flex max-w-full items-center gap-1">
            <Player file={f} />
            <DownloadButton
              label={format(dict.files.downloadNamed, { name: f.fileName })}
              onClick={() => open(f)}
            />
          </div>
        ))}
      {files
        .filter((f) => !f.previewUrl || f.contentType === "application/pdf")
        .map((f) => {
          const pdf = isPdf(f.contentType);
          const chip = (
            <button
              key={f.id}
              type="button"
              onClick={() => (pdf ? setPreviewing(f) : open(f))}
              aria-label={format(pdf ? dict.files.previewNamed : dict.files.downloadNamed, {
                name: f.fileName,
              })}
              className="flex items-center gap-2 rounded-lg border border-line bg-background px-2 py-1.5 text-start hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
            >
              <FileText aria-hidden className="size-5 shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <bdi className="block truncate text-xs font-medium">{f.fileName}</bdi>
                <span className="block text-[11px] text-muted">{formatSize(f.size, lang)}</span>
              </span>
              {pdf ? (
                <Eye aria-hidden className="size-4 shrink-0 text-muted" />
              ) : (
                <Download aria-hidden className="size-4 shrink-0 text-muted" />
              )}
            </button>
          );
          return pdf ? (
            <div key={f.id} className="flex max-w-full items-center gap-1">
              {chip}
              <DownloadButton
                label={format(dict.files.downloadNamed, { name: f.fileName })}
                onClick={() => open(f)}
              />
            </div>
          ) : (
            chip
          );
        })}
      {previewing && (
        <PdfPreview
          dict={dict}
          name={previewing.fileName}
          urlPath={`/chat-files/${previewing.id}/url`}
          onDownload={() => open(previewing)}
          onClose={() => setPreviewing(null)}
        />
      )}
    </div>
  );
}
