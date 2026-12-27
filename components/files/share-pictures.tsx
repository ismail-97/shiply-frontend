"use client";

import { Share2, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { canSharePictures, nextShare } from "@/lib/files/share";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { PiecesBadge } from "./pieces";
import type { Attachment, FilesDict } from "./types";

interface PictureGroup {
  id: string;
  /** The customer, when pictures of several shipments are listed together. */
  name?: string;
  pictures: Attachment[];
}

export interface Pictures {
  groups: PictureGroup[];
  /** How many shipments there are; more than `groups` when only the first are listed. */
  total: number;
}

type Load = (signal: AbortSignal) => Promise<Pictures>;

const never = () => () => {};

/** Sends pictures through the device's own share menu. Hidden where the browser has none. */
export function SharePictures({
  dict,
  load,
  allPicked = false,
  className,
}: {
  dict: FilesDict;
  load: Load;
  /** Starts with every picture picked. Not for several customers: each should get only their own. */
  allPicked?: boolean;
  className?: string;
}) {
  const t = dict.files;
  const [open, setOpen] = useState(false);
  const supported = useSyncExternalStore(never, canSharePictures, () => false);
  if (!supported) return null;
  return (
    <>
      <Button
        size="icon"
        variant="outline"
        className={cn("shrink-0", className)}
        aria-label={t.share}
        title={t.share}
        onClick={() => setOpen(true)}
      >
        <Share2 aria-hidden className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={t.share} className="max-w-2xl">
          <DialogClose
            aria-label={t.close}
            className="absolute end-4 top-4 grid size-8 place-items-center rounded-lg text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X aria-hidden className="size-4" />
          </DialogClose>
          <Picker dict={dict} load={load} allPicked={allPicked} />
        </DialogContent>
      </Dialog>
    </>
  );
}

async function fetchPicture(p: Attachment, signal: AbortSignal): Promise<File> {
  // Past the browser's cache: a copy kept for an <img> may not be readable by a script.
  const get = (url: string) => fetch(url, { cache: "no-store", signal });
  let res = await get(p.previewUrl!);
  if (!res.ok) {
    // The link lasts minutes, and the window may have been open for longer.
    const { url } = await authedApi<{ url: string }>(`/attachments/${p.id}/url?inline=true`, {
      signal,
    });
    res = await get(url);
  }
  if (!res.ok) throw new Error(`Storage answered ${res.status}`);
  // Browsers go by the extension when they decide what may be shared.
  const extension = p.contentType.replace("image/", "").replace("jpeg", "jpg");
  const name = /\.(jpe?g|png|webp)$/i.test(p.fileName) ? p.fileName : `${p.fileName}.${extension}`;
  return new File([await res.blob()], name, { type: p.contentType });
}

function Picker({ dict, load, allPicked }: { dict: FilesDict; load: Load; allPicked: boolean }) {
  const t = dict.files;
  const [found, setFound] = useState<Pictures | null>(null);
  const groups = found?.groups;
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const ready = useRef<{ key: string; files: File[] } | null>(null);
  const closed = useRef<AbortController | null>(null);

  // Loaded once, when the window opens.
  const first = useRef({ load, allPicked, errors: dict.errors });
  useEffect(() => {
    const controller = new AbortController();
    closed.current = controller;
    const { load: read, allPicked: all, errors } = first.current;
    read(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setFound(result);
        if (all) setPicked(new Set(result.groups.flatMap((g) => g.pictures.map((p) => p.id))));
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setFailure(errorMessage(err, errors));
      });
    return () => controller.abort();
  }, []);

  const pictures = groups?.flatMap((g) => g.pictures) ?? [];
  const chosen = pictures.filter((p) => picked.has(p.id));

  function pick(list: Attachment[], on: boolean) {
    setNotice(null);
    setPicked((was) => {
      const next = new Set(was);
      list.forEach((p) => (on ? next.add(p.id) : next.delete(p.id)));
      return next;
    });
  }

  async function share() {
    const { signal } = closed.current!;
    const batch = nextShare(chosen);
    const key = batch.map((p) => p.id).join();
    setBusy(true);
    setNotice(null);
    setFailure(null);
    try {
      if (ready.current?.key !== key)
        ready.current = {
          key,
          files: await Promise.all(batch.map((p) => fetchPicture(p, signal))),
        };
      if (signal.aborted) return;
      await navigator.share({ files: ready.current.files });
      ready.current = null;
      // What was sent is no longer picked, so the next tap goes on with the rest.
      pick(batch, false);
      const left = chosen.length - batch.length;
      if (left) setNotice(format(t.shareMore, { count: left }));
    } catch (err) {
      if (signal.aborted) return;
      const name = err instanceof Error || err instanceof DOMException ? err.name : "";
      // A slow download outlasts the tap that allows sharing; the files are kept for the next one.
      if (name === "NotAllowedError") setNotice(t.shareReady);
      else if (name !== "AbortError") setFailure(t.shareFailed);
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  const toggle = (label: string, list: Attachment[]) => {
    const on = list.filter((p) => picked.has(p.id)).length;
    return (
      <label className="flex min-w-0 items-center gap-2 font-medium">
        <input
          type="checkbox"
          className="size-4 shrink-0 accent-accent"
          checked={on === list.length}
          ref={(el) => {
            if (el) el.indeterminate = on > 0 && on < list.length;
          }}
          disabled={busy}
          onChange={(e) => pick(list, e.target.checked)}
        />
        <bdi className="truncate">{label}</bdi>
      </label>
    );
  };

  return (
    <div className="flex flex-col gap-3 text-sm">
      {!groups && !failure && (
        <p role="status" className="text-muted">
          {t.gettingPictures}
        </p>
      )}
      {groups && !pictures.length && <p className="text-muted">{t.noPictures}</p>}
      {pictures.length > 0 && (
        <>
          {toggle(t.selectAll, pictures)}
          <div className="-mx-1 flex max-h-[55vh] flex-col gap-4 overflow-y-auto px-1 pb-1">
            {groups!.map((g) => (
              <section key={g.id} aria-label={g.name} className="flex flex-col gap-2">
                {g.name && toggle(g.name, g.pictures)}
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {g.pictures.map((p) => (
                    <li key={p.id}>
                      <label className="relative block cursor-pointer overflow-hidden rounded-lg border border-line bg-surface has-checked:border-accent has-checked:ring-2 has-checked:ring-accent/40 has-focus-visible:outline-2 has-focus-visible:outline-accent">
                        {/* The link is signed and short-lived, so it cannot go through the optimizer. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.previewUrl!}
                          alt=""
                          loading="lazy"
                          className="h-24 w-full object-contain"
                        />
                        <PiecesBadge t={t} count={p.pieces} />
                        <input
                          type="checkbox"
                          aria-label={p.fileName}
                          className="absolute end-1.5 top-1.5 size-4 accent-accent"
                          checked={picked.has(p.id)}
                          disabled={busy}
                          onChange={(e) => pick([p], e.target.checked)}
                        />
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
      {found && found.groups.length < found.total && (
        <p className="text-muted">
          {format(t.firstShipments, { count: found.groups.length, total: found.total })}
        </p>
      )}
      {failure && <Alert>{failure}</Alert>}
      {pictures.length > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p role="status" className="text-muted">
            {busy ? t.gettingPictures : (notice ?? format(t.selected, { count: chosen.length }))}
          </p>
          <Button
            size="icon"
            className="size-10 shrink-0"
            aria-label={t.share}
            title={t.share}
            loading={busy}
            disabled={!chosen.length}
            onClick={() => void share()}
          >
            {!busy && <Share2 aria-hidden className="size-4" />}
          </Button>
        </div>
      )}
    </div>
  );
}
