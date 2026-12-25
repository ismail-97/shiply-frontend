"use client";

import { Download, ExternalLink, Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import type { FilesDict } from "./types";

export const isPdf = (contentType: string) => contentType === "application/pdf";

/** A PDF shown in the page, with the other way out: saving it. */
export function PdfPreview({
  dict,
  name,
  urlPath,
  onDownload,
  onClose,
}: {
  dict: FilesDict;
  name: string;
  /** The file's link endpoint; the preview asks it for a link that shows the file. */
  urlPath: string;
  onDownload: () => void;
  onClose: () => void;
}) {
  const t = dict.files;
  const [url, setUrl] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    authedApi<{ url: string }>(`${urlPath}?inline=true`)
      .then((r) => current && setUrl(r.url))
      .catch((err) => current && setFailure(errorMessage(err, dict.errors)));
    return () => {
      current = false;
    };
  }, [urlPath, dict.errors]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={name}
        className="flex h-[90dvh] max-w-4xl flex-col p-3 [&>div]:mt-2 [&>div]:flex [&>div]:min-h-0 [&>div]:flex-1 [&>div]:flex-col"
      >
        <div className="flex flex-wrap justify-end gap-2 pb-2">
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ExternalLink aria-hidden className="size-4" />
              {t.openInTab}
            </a>
          )}
          <Button size="sm" variant="outline" onClick={onDownload}>
            <Download aria-hidden className="size-4" />
            {t.download}
          </Button>
          <DialogClose asChild>
            <Button size="sm" variant="outline">
              {t.close}
            </Button>
          </DialogClose>
        </div>
        {failure && <Alert>{failure}</Alert>}
        {!url && !failure && <Skeleton className="min-h-0 flex-1 rounded-lg" />}
        {url && (
          <iframe
            src={url}
            title={name}
            className="min-h-0 w-full flex-1 rounded-lg border border-line bg-white"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const icon =
  "grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent";

/** Preview and download side by side, for a PDF in a list. */
export function PdfActions({
  dict,
  name,
  onPreview,
  onDownload,
  className,
}: {
  dict: FilesDict;
  name: string;
  onPreview: () => void;
  onDownload: () => void;
  className?: string;
}) {
  const t = dict.files;
  const preview = format(t.previewNamed, { name });
  const download = format(t.downloadNamed, { name });
  return (
    <span className={cn("flex items-center", className)}>
      <button
        type="button"
        aria-label={preview}
        title={t.preview}
        onClick={onPreview}
        className={icon}
      >
        <Eye aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        aria-label={download}
        title={t.download}
        onClick={onDownload}
        className={icon}
      >
        <Download aria-hidden className="size-4" />
      </button>
    </span>
  );
}
