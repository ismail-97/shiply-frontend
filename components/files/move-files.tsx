"use client";

import { ArrowRightLeft, FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Attachment, FilesDict } from "./types";

type Words = FilesDict & Pick<Dictionary, "master">;

export interface LegRef {
  id: string;
  name: string;
}

/** Files picked in one flight of a ticket go to another flight of the same ticket. */
export function MoveFiles({
  dict,
  files,
  legs,
  onMoved,
}: {
  dict: Words;
  files: Attachment[];
  /** The other flights of the ticket. */
  legs: LegRef[];
  onMoved: () => void;
}) {
  const t = dict.files;
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        size="icon"
        variant="outline"
        aria-label={t.move}
        title={t.move}
        onClick={() => setOpen(true)}
      >
        <ArrowRightLeft aria-hidden className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={t.move} className="max-w-2xl">
          <Picker
            dict={dict}
            files={files}
            legs={legs}
            onMoved={() => {
              setOpen(false);
              onMoved();
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Picker({
  dict,
  files,
  legs,
  onMoved,
}: {
  dict: Words;
  files: Attachment[];
  legs: LegRef[];
  onMoved: () => void;
}) {
  const t = dict.files;
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [to, setTo] = useState(legs[0].id);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const chosen = files.filter((f) => picked.has(f.id));

  function toggle(id: string, on: boolean) {
    setPicked((was) => {
      const next = new Set(was);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function move() {
    setBusy(true);
    setFailure(null);
    try {
      await authedApi("/attachments/move", {
        body: { ids: chosen.map((f) => f.id), ticketLegId: to },
      });
      toast.success(dict.master.saved);
      onMoved();
    } catch (err) {
      setFailure(errorMessage(err, dict.errors));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {legs.length > 1 ? (
        <Select aria-label={t.moveTo} value={to} onChange={(e) => setTo(e.target.value)}>
          {legs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
      ) : (
        <p className="text-muted">
          {t.moveTo}: <bdi className="font-medium text-foreground">{legs[0].name}</bdi>
        </p>
      )}
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          className="size-4 accent-accent"
          checked={chosen.length === files.length}
          ref={(el) => {
            if (el) el.indeterminate = chosen.length > 0 && chosen.length < files.length;
          }}
          disabled={busy}
          onChange={(e) => setPicked(new Set(e.target.checked ? files.map((f) => f.id) : []))}
        />
        {t.selectAll}
      </label>
      <ul className="-mx-1 grid max-h-[50vh] grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5">
        {files.map((f) => (
          <li key={f.id}>
            <label
              title={f.fileName}
              className="relative block cursor-pointer overflow-hidden rounded-lg border border-line bg-surface has-checked:border-accent has-checked:ring-2 has-checked:ring-accent/40 has-focus-visible:outline-2 has-focus-visible:outline-accent"
            >
              {f.previewUrl ? (
                /* The link is signed and short-lived, so it cannot go through the optimizer. */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={f.previewUrl}
                  alt=""
                  loading="lazy"
                  className="h-24 w-full object-contain"
                />
              ) : (
                <span className="flex h-24 flex-col items-center justify-center gap-1 px-2 text-xs">
                  <FileText aria-hidden className="size-6 text-muted" />
                  <bdi className="max-w-full truncate">{f.fileName}</bdi>
                </span>
              )}
              <input
                type="checkbox"
                aria-label={f.fileName}
                className="absolute end-1.5 top-1.5 size-4 accent-accent"
                checked={picked.has(f.id)}
                disabled={busy}
                onChange={(e) => toggle(f.id, e.target.checked)}
              />
            </label>
          </li>
        ))}
      </ul>
      {failure && <Alert>{failure}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted">
          {format(t.selected, { count: chosen.length })}
        </p>
        <div className="flex gap-2">
          <DialogClose asChild>
            <Button variant="outline">{t.cancel}</Button>
          </DialogClose>
          <Button loading={busy} disabled={!chosen.length} onClick={() => void move()}>
            {t.moveAction}
          </Button>
        </div>
      </div>
    </div>
  );
}
