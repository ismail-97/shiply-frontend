import { Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "@/lib/i18n/format";
import type { ShipmentsDict } from "@/lib/shipments/types";

/** The most the server changes in one request. */
const MAX_SELECTED = 100;

/** Floats over the list while shipments are being selected. */
export function SelectionBar({
  dict,
  count,
  onEdit,
  onCancel,
}: {
  dict: ShipmentsDict;
  count: number;
  onEdit: () => void;
  onCancel: () => void;
}) {
  const t = dict.shipments;
  const tooMany = count > MAX_SELECTED;
  return (
    <div
      role="toolbar"
      aria-label={t.select}
      className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-line bg-background py-2 pe-2 ps-4 shadow-xl"
    >
      <p role="status" className="text-sm font-medium tabular-nums">
        {format(t.selectedCount, { count })}
        {tooMany && (
          <span className="block text-xs text-danger">
            {format(t.bulkLimit, { max: MAX_SELECTED })}
          </span>
        )}
      </p>
      <Button size="sm" disabled={count === 0 || tooMany} onClick={onEdit}>
        <Pencil aria-hidden className="size-3.5" />
        {t.bulkEdit}
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="w-8 p-0"
        aria-label={dict.master.cancel}
        title={dict.master.cancel}
        onClick={onCancel}
      >
        <X aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
