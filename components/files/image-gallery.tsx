"use client";

import { ChevronLeft, ChevronRight, Crop, Eye, RotateCcw, Users, X } from "lucide-react";
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/errors";
import type { Area, PictureEdit } from "@/lib/files/edit-picture";
import { ApiError } from "@/lib/http";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { CropBox } from "./crop-box";
import { DownloadButton } from "./download-button";
import { PiecesBadge } from "./pieces";
import type { FilesDict, PortalFile } from "./types";

const arrow =
  "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white";

const THUMBNAILS = 4;
const SWIPE_PX = 40;
/** Where a crop starts: a little inside the edges, so its corners are easy to see. */
const FIRST_CROP: Area = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
const NO_EDIT = { id: "", degrees: 0, crop: null };

const tool =
  "size-8 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text";

/** Images as small thumbnails; one opens a window that steps through all of them. */
export function ImageGallery<T extends PortalFile & { shared?: boolean; pieces?: number | null }>({
  dict,
  images,
  onDownload,
  actions,
  onEdit,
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
  /** Saves the edited picture, and gives the link of the new one. */
  onEdit?: (file: T, edit: PictureEdit) => Promise<string>;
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
  const [edit, setEdit] = useState<PictureEdit & { id: string }>(NO_EDIT);
  const [onShow, setOnShow] = useState<HTMLImageElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // An edit belongs to the picture on show, and is only on screen until it is saved.
  const { degrees, crop } = current && edit.id === current.id ? edit : NO_EDIT;
  const editing = degrees !== 0 || crop !== null;
  const undoEdit = () => {
    setEdit(NO_EDIT);
    setFailure(null);
  };

  async function saveEdit(file: T) {
    setSaving(true);
    setFailure(null);
    try {
      const url = await onEdit!(file, { degrees, crop });
      // Loaded first, so the picture does not flash back to how it was.
      const next = new Image();
      next.src = url;
      await next.decode().catch(() => undefined);
      setLinks((l) => ({ ...l, [file.id]: url }));
      undoEdit();
    } catch (err) {
      setFailure(err instanceof ApiError ? errorMessage(err, dict.errors) : (err as Error).message);
    }
    setSaving(false);
  }

  const step = (by: number) => {
    // An unsaved edit is saved or cancelled first.
    if (!editing) setShown((index + by + images.length) % images.length);
  };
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
                    className="h-44 w-full object-contain"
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
          if (next || saving) return;
          undoEdit();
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
                    className="relative grid h-full w-full shrink-0 place-items-center [container-type:size]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      ref={i === index ? setOnShow : undefined}
                      src={source(f)}
                      alt={f.fileName}
                      draggable={false}
                      onLoad={() => !links[f.id] && keep(f)}
                      onError={() => keep(f)}
                      style={i === index && degrees ? { rotate: `${degrees}deg` } : undefined}
                      className={cn(
                        "max-h-[62vh] max-w-full object-contain",
                        // On its side, the picture's width has to fit the height of the window.
                        i === index &&
                          degrees % 180 !== 0 &&
                          "absolute left-1/2 top-1/2 max-h-[100cqw] max-w-[100cqh] -translate-x-1/2 -translate-y-1/2",
                      )}
                    />
                    {i === index && crop && onShow && (
                      <CropBox
                        t={t}
                        picture={onShow}
                        area={crop}
                        onChange={(next) => setEdit((e) => ({ ...e, crop: next }))}
                      />
                    )}
                  </div>
                ))}
              </div>
              {!crop && <PiecesBadge t={t} count={current.pieces} />}
              {images.length > 1 && !editing && (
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
            {failure && (
              <div className="mt-3">
                <Alert>{failure}</Alert>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm">
              {!editing && actions?.(current)}
              {onEdit && !editing && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t.crop}
                  title={t.crop}
                  className={tool}
                  onClick={() => {
                    setFailure(null);
                    setEdit({ id: current.id, degrees: 0, crop: FIRST_CROP });
                  }}
                >
                  <Crop aria-hidden className="size-4" />
                </Button>
              )}
              {onEdit && !crop && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t.rotate}
                  title={t.rotate}
                  disabled={saving}
                  className={tool}
                  onClick={() => {
                    setFailure(null);
                    // A quarter turn to the left.
                    setEdit({ id: current.id, degrees: (degrees + 270) % 360, crop: null });
                  }}
                >
                  <RotateCcw aria-hidden className="size-4" />
                </Button>
              )}
              {editing ? (
                <>
                  <Button size="sm" variant="outline" disabled={saving} onClick={undoEdit}>
                    {t.cancel}
                  </Button>
                  <Button size="sm" loading={saving} onClick={() => void saveEdit(current)}>
                    {t.save}
                  </Button>
                </>
              ) : (
                download(current)
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
