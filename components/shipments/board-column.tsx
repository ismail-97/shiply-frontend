"use client";

import { Package } from "lucide-react";
import { useEffect, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectAll } from "@/components/ui/select-all";
import { Skeleton } from "@/components/ui/skeleton";
import { useLoadMore } from "@/hooks/use-load-more";
import type { Selection } from "@/hooks/use-selection";
import { useUnread } from "@/lib/chat/use-unread";
import { format } from "@/lib/i18n/format";
import { BADGE_KEY, COLUMN_TONE } from "@/lib/shipments/status";
import type { BackendStatus, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { cn } from "@/lib/utils";
import { withMoves, type Moves } from "./moves";
import { DRAG_TYPE, ShipmentCard } from "./shipment-card";

export function BoardColumn({
  dict,
  lang,
  status,
  search,
  filters,
  version,
  moves,
  selection,
  onTotal,
  onMove,
  onOpen,
}: {
  dict: ShipmentsDict;
  lang: string;
  status: BackendStatus;
  search: string;
  /** Query parameters of the page's filters. */
  filters: Record<string, string>;
  version: number;
  /** Cards on their way to another column, shown there before the server confirms. */
  moves: Moves;
  /** Set while shipments are being selected. */
  selection?: Selection;
  onTotal: (status: BackendStatus, total: number) => void;
  onMove: (shipment: Shipment, status: BackendStatus) => void;
  onOpen: (shipment: Shipment) => void;
}) {
  const [over, setOver] = useState(false);
  const label = dict.status[BADGE_KEY[status]];
  const tone = COLUMN_TONE[status];

  const params = new URLSearchParams({ ...filters, status, sort: "created", order: "desc" });
  if (search) params.set("q", search);
  const { failed, hasMore, showMore, ...loaded } = useLoadMore<Shipment>(
    `/shipments?${params}`,
    version,
  );
  const { items, total } = withMoves(status, loaded, moves);

  useEffect(() => {
    if (total !== null) onTotal(status, total);
  }, [onTotal, status, total]);

  const unread = useUnread(
    "shipment",
    items.map((i) => i.id),
  );

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const data = e.dataTransfer.getData(DRAG_TYPE);
    if (!data) return;
    const shipment = JSON.parse(data) as Shipment;
    if (shipment.status !== status) onMove(shipment, status);
  }

  return (
    <section
      aria-label={label}
      data-drop-status={status}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={cn(
        "flex h-[calc(100dvh-131px-var(--chips-height,0px))] min-h-96 w-56 shrink-0 flex-col overflow-hidden rounded-2xl border border-line",
        tone.surface,
        over && "border-accent ring-2 ring-accent/30",
        "data-[touch-over]:border-accent data-[touch-over]:ring-2 data-[touch-over]:ring-accent/30",
      )}
    >
      <div aria-hidden className={cn("h-1 shrink-0", tone.bar)} />
      <h2 className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-semibold">
        <span className="flex min-w-0 items-center gap-2">
          {selection && (
            <SelectAll
              ids={items.map((s) => s.id)}
              selection={selection}
              label={format(dict.shipments.selectShown, { name: label })}
            />
          )}
          <span className="truncate">{label}</span>
        </span>
        <span className="rounded-full bg-background px-2 py-0.5 text-xs font-medium text-muted tabular-nums shadow-sm">
          {total ?? "…"}
        </span>
      </h2>
      {failed && <p className="px-3 pb-2 text-xs text-danger">{dict.table.loadError}</p>}
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2 [scrollbar-width:thin]">
        {total === null &&
          !failed &&
          Array.from({ length: 8 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-44 w-full rounded-2xl" />
            </li>
          ))}
        {total === 0 && (
          <li
            aria-hidden
            className="grid flex-1 place-items-center rounded-xl border-2 border-dashed border-line"
          >
            <Package className="size-7 text-muted/50" />
          </li>
        )}
        {items.map((s) => (
          <ShipmentCard
            key={s.id}
            dict={dict}
            lang={lang}
            shipment={s}
            unread={unread[s.id]}
            onOpen={onOpen}
            onMove={(to) => onMove(s, to)}
            selection={selection}
          />
        ))}
        {hasMore && (
          <li>
            <Button variant="ghost" size="sm" className="w-full" onClick={showMore}>
              {dict.shipments.showMore}
            </Button>
          </li>
        )}
      </ul>
    </section>
  );
}
