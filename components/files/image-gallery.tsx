"use client";

import { ChevronLeft, ChevronRight, Eye, Users, X } from "lucide-react";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { DownloadButton } from "./download-button";
import { PiecesBadge } from "./pieces";
import type { FilesDict, PortalFile } from "./types";

const arrow =
  "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white";

const THUMBNAILS = 4;
const SWIPE_PX = 40;

/** Images as small thumbnails; one opens a window that steps through all of them. */
export function ImageGallery<T extends PortalFile & { shared?: boolean; pieces?: number | null }>({
  dict,
  images,
  onDownload,
  actions,
  full,
  caption,
  open: controlledOpen,
  onOpenChange,
  carouselOnly,
}: {
  dict: FilesDict;
  images: T[];
  onDownload: (file: T) => void;
  /** What can be done with the image on show. */
  actions?: (file: T) => ReactNode;
  /** Shows every picture itself, at its own size up to a comfortable one, not as thumbnails. */
  full?: boolean;
  /** A line under the picture on show, such as who sent it. */
  caption?: (file: T) => ReactNode;
  /** Opens the pictures from outside, as a click on a thumbnail does. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** No thumbnails of its own: only what opens when they are clicked. */
  carouselOnly?: boolean;
}) {
  const t = dict.files;
  // Several pictures open as a grid first, where each shows at a size worth looking at; a click
  // on one opens the window that steps through them. A lone picture goes straight there.
  const [shownAt, setShown] = useState<number | null>(null);
  const [ownGrid, setOwnGrid] = useState(false);
  const grid = controlledOpen ?? ownGrid;
  const setGrid = (next: boolean) => (onOpenChange ?? setOwnGrid)(next);
  const single = images.length === 1;
  const shown = shownAt ?? (grid && single ? 0 : null);
  const open = (at: number) => (single ? setShown(at) : setGrid(true));
  // The first link that worked is kept, so reloading the list does not download a picture again.
  const [links, setLinks] = useState<Record<string, string>>({});
  const source = (file: T) => links[file.id] ?? file.previewUrl!;
  const keep = (file: T) => setLinks((l) => ({ ...l, [file.id]: file.previewUrl! }));

  // Removing the image on show moves to its neighbour.
  const index = shown === null ? 0 : Math.min(shown, images.length - 1);
  const current = shown === null ? undefined : images[index];
  const step = (by: number) => setShown((index + by + images.length) % images.length);
  const more = images.length - THUMBNAILS;

  const rtl = () => document.documentElement.dir === "rtl";
  const pressedAt = useRef<number | null>(null);

  function onPointerUp(e: PointerEvent) {
    const moved = e.clientX - (pressedAt.current ?? e.clientX);
    pressedAt.current = null;
    if (images.length > 1 && Math.abs(moved) > SWIPE_PX) step(moved < 0 !== rtl() ? 1 : -1);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const forward = rtl() ? "ArrowLeft" : "ArrowRight";
    step(e.key === forward ? 1 : -1);
  }

  const download = (file: T, className?: string) => (
    <DownloadButton
      label={format(t.downloadNamed, { name: file.fileName })}
      onClick={() => onDownload(file)}
      className={className}
    />
  );

  const pictures = (
    <ul className="flex flex-col items-start gap-2">
      {images.map((f, i) => (
        <li key={f.id} className="relative max-w-full">
          <button
            type="button"
            onClick={() => open(i)}
            aria-label={format(t.view, { name: f.fileName })}
            className="block max-w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={source(f)}
              alt={f.fileName}
              onLoad={() => !links[f.id] && keep(f)}
              onError={() => keep(f)}
              className="h-auto max-h-72 w-auto max-w-full"
            />
          </button>
          <PiecesBadge t={t} count={f.pieces} />
          {download(
            f,
            "absolute end-1 top-1 bg-black/55 text-white hover:bg-black/75 hover:text-white",
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {full && !carouselOnly && pictures}
      <ul className={cn("flex flex-wrap gap-2", (full || carouselOnly) && "hidden")}>
        {images.slice(0, full ? 0 : THUMBNAILS).map((f, i) => (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={
                format(t.view, { name: f.fileName }) +
                (more > 0 && i === THUMBNAILS - 1 ? ` (+${more})` : "")
              }
              title={f.fileName}
              className="group relative block size-20 overflow-hidden rounded-lg border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {/* The link is signed and short-lived, so it cannot go through the image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={source(f)}
                alt={f.fileName}
                onLoad={() => !links[f.id] && keep(f)}
                onError={() => keep(f)}
                className="size-full object-cover"
              />
              {more > 0 && i === THUMBNAILS - 1 ? (
                <span
                  dir="ltr"
                  className="absolute inset-0 grid place-items-center bg-black/55 text-base font-semibold text-white transition-colors group-hover:bg-black/70"
                >
                  +{more}
                </span>
              ) : (
                <span className="absolute inset-0 grid place-items-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Eye aria-hidden className="size-5" />
                </span>
              )}
              <PiecesBadge t={t} count={f.pieces} />
              {f.shared && (
                <span
                  title={t.shared}
                  className="absolute end-1 top-1 grid size-5 place-items-center rounded-full bg-accent text-white"
                >
                  <Users aria-hidden className="size-3" />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={grid && images.length > 1} onOpenChange={setGrid}>
        <DialogContent title={format(t.pictures, { count: images.length })} className="max-w-5xl">
          <DialogClose
            aria-label={t.close}
            className="absolute end-4 top-4 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X aria-hidden className="size-4" />
          </DialogClose>
          <ul className="grid max-h-[72vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
            {images.map((f, i) => (
              <li key={f.id} className="relative">
                <button
                  type="button"
                  onClick={() => setShown(i)}
                  aria-label={format(t.view, { name: f.fileName })}
                  title={f.fileName}
                  className="block w-full overflow-hidden rounded-lg border border-line bg-surface focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {/* The link is signed and short-lived, so it cannot go through the optimizer. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={source(f)}
                    alt={f.fileName}
                    onLoad={() => !links[f.id] && keep(f)}
                    onError={() => keep(f)}
                    className="h-44 w-full object-cover"
                  />
                </button>
                <PiecesBadge t={t} count={f.pieces} />
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!current}
        onOpenChange={(next) => {
          if (next) return;
          setShown(null);
          if (single) setGrid(false);
        }}
      >
        {current && (
          <DialogContent
            title={current.fileName}
            description={format(t.position, { n: index + 1, total: images.length })}
            className="max-w-4xl"
            onKeyDown={onKeyDown}
          >
            <DialogClose
              aria-label={t.close}
              className="absolute end-4 top-4 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X aria-hidden className="size-4" />
            </DialogClose>
            <div
              className="relative h-[62vh] touch-pan-y select-none overflow-hidden rounded-lg bg-surface"
              onPointerDown={(e) => (pressedAt.current = e.clientX)}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (pressedAt.current = null)}
            >
              {/* Every picture is loaded side by side, so moving only slides the row. */}
              <div
                style={{ "--at": index } as CSSProperties}
                className="flex h-full translate-x-[calc(var(--at)*-100%)] transition-transform duration-300 ease-out motion-reduce:transition-none rtl:translate-x-[calc(var(--at)*100%)]"
              >
                {images.map((f, i) => (
                  <div
                    key={f.id}
                    inert={i !== index}
                    className="grid h-full w-full shrink-0 place-items-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={source(f)}
                      alt={f.fileName}
                      draggable={false}
                      onLoad={() => !links[f.id] && keep(f)}
                      onError={() => keep(f)}
                      className="max-h-[62vh] max-w-full object-contain"
                    />
                  </div>
                ))}
              </div>
              <PiecesBadge t={t} count={current.pieces} />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label={t.previous}
                    onClick={() => step(-1)}
                    className={cn(arrow, "start-2")}
                  >
                    <ChevronLeft aria-hidden className="size-5 rtl:-scale-x-100" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.next}
                    onClick={() => step(1)}
                    className={cn(arrow, "end-2")}
                  >
                    <ChevronRight aria-hidden className="size-5 rtl:-scale-x-100" />
                  </button>
                </>
              )}
            </div>
            {caption?.(current) && (
              <p className="mt-2 text-center text-sm text-muted">{caption(current)}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm">
              {actions?.(current)}
              {download(current)}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
