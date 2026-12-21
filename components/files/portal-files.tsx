"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { useApiResource } from "@/hooks/use-api-resource";
import { errorMessage } from "@/lib/errors";
import type { Paginated } from "@/lib/pagination";
import { ImageGallery } from "./image-gallery";
import { downloadFile } from "./download-file";
import { formatSize, type FilesDict, type PortalFile } from "./types";

/** The files staff shared with the customer. Nothing is shown when there are none. */
export function PortalFiles({
  dict,
  lang,
  shipmentId,
}: {
  dict: FilesDict;
  lang: string;
  shipmentId: string;
}) {
  const base = `/portal/shipments/${shipmentId}/files`;
  const [failure, setFailure] = useState<string | null>(null);
  const { data } = useApiResource<Paginated<PortalFile>>(`${base}?limit=50`, dict.errors);
  if (!data?.items.length) return null;

  const open = (id: string) => {
    setFailure(null);
    downloadFile(`${base}/${id}/url`).catch((err: unknown) =>
      setFailure(errorMessage(err, dict.errors)),
    );
  };

  const images = data.items.filter((f) => f.previewUrl);
  const documents = data.items.filter((f) => !f.previewUrl);

  return (
    <section className="rounded-xl border border-line bg-background p-4 text-sm">
      <h2 className="mb-2 font-semibold">{dict.files.title}</h2>
      {failure && <Alert>{failure}</Alert>}
      <div className="flex flex-col gap-3">
        {images.length > 0 && (
          <ImageGallery dict={dict} images={images} onDownload={(f) => open(f.id)} />
        )}
        <ul className="flex flex-col gap-1">
          {documents.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => open(f.id)}
                className="min-w-0 truncate rounded text-start font-medium hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
              >
                <bdi>{f.fileName}</bdi>
              </button>
              <span className="shrink-0 text-xs text-muted">{formatSize(f.size, lang)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
