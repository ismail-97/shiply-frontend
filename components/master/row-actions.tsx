"use client";

import { MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Archivable, MasterDict } from "./types";

/** Edit / archive menu for a master-data row. `extra` adds entity-specific items above the divider. */
export function RowActions({
  dict,
  path,
  item,
  onEdit,
  onChanged,
  extra,
}: {
  dict: MasterDict;
  path: string;
  item: Archivable;
  onEdit: () => void;
  onChanged: () => void;
  extra?: ReactNode;
}) {
  const t = dict.master;
  const archived = !!item.archivedAt;

  async function toggle() {
    try {
      await authedApi(`${path}/${item.id}/${archived ? "unarchive" : "archive"}`, {
        method: "POST",
        body: {},
      });
      toast.success(format(archived ? t.restoredToast : t.archivedToast, { name: item.name }));
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={format(t.rowMenu, { name: item.name })}>
          <MoreHorizontal aria-hidden className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>{t.edit}</DropdownMenuItem>
        {extra}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void toggle()}>
          {archived ? t.unarchive : t.archive}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
