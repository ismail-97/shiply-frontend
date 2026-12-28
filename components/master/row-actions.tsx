"use client";

import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Archivable, MasterDict } from "./types";

/** What can be done with a record, at the top of its drawer. `extra` sits between edit and archive. */
export function RowActions({
  dict,
  path,
  item,
  onEdit,
  onArchived,
  extra,
}: {
  dict: Pick<MasterDict, "master" | "errors">;
  path: string;
  item: Archivable;
  onEdit: () => void;
  /** Archived or restored: the record usually leaves the list behind the drawer. */
  onArchived: () => void;
  extra?: ReactNode;
}) {
  const t = dict.master;
  const [busy, setBusy] = useState(false);
  const archived = !!item.archivedAt;
  const Icon = archived ? ArchiveRestore : Archive;

  async function toggle() {
    setBusy(true);
    try {
      await authedApi(`${path}/${item.id}/${archived ? "unarchive" : "archive"}`, {
        method: "POST",
        body: {},
      });
      toast.success(format(archived ? t.restoredToast : t.archivedToast, { name: item.name }));
      onArchived();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={onEdit}>
        <Pencil aria-hidden className="size-3.5" />
        {t.edit}
      </Button>
      {extra}
      <Button size="sm" variant="outline" loading={busy} onClick={() => void toggle()}>
        {!busy && <Icon aria-hidden className="size-3.5" />}
        {archived ? t.unarchive : t.archive}
      </Button>
    </div>
  );
}
