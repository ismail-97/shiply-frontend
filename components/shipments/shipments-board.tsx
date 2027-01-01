"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Selection } from "@/hooks/use-selection";
import type { ShipmentFiltersState } from "@/hooks/use-shipment-filters";
import { errorMessage } from "@/lib/errors";
import { STATUSES } from "@/lib/shipments/status";
import type { BackendStatus, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { BoardColumn } from "./board-column";
import { BoardScroller } from "./board-scroller";
import { changeStatus } from "./change-status";
import type { Moves } from "./moves";

/** Mounted again by the page for every new search or filter, so each starts from a clean board. */
export function ShipmentsBoard({
  dict,
  lang,
  search,
  filters,
  version,
  selection,
  onChanged,
  onOpen,
}: {
  dict: ShipmentsDict;
  lang: string;
  search: string;
  filters: ShipmentFiltersState;
  version: number;
  /** Set while shipments are being selected. */
  selection?: Selection;
  onChanged: () => void;
  onOpen: (shipment: Shipment) => void;
}) {
  const t = dict.shipments;
  const chosen = filters.filters.status;
  const columns = chosen.length ? chosen : STATUSES;
  const [totals, setTotals] = useState<Partial<Record<BackendStatus, number>>>({});
  const onTotal = useCallback(
    (status: BackendStatus, total: number) => setTotals((prev) => ({ ...prev, [status]: total })),
    [],
  );
  const nothing = filters.count > 0 && columns.every((s) => totals[s] === 0);

  const [moves, setMoves] = useState<Moves>({});
  const latestVersion = useRef(version);
  useEffect(() => {
    latestVersion.current = version;
  });
  // One at a time, so two quick moves of a card reach the server in order.
  const queue = useRef(Promise.resolve());

  /** The card changes column at once, and goes back if the server refuses. */
  function move(shipment: Shipment, to: BackendStatus) {
    const { id } = shipment;
    const entry = { shipment: { ...shipment, status: to }, settledAt: null };
    setMoves((all) => ({ ...all, [id]: entry }));
    queue.current = queue.current.then(async () => {
      try {
        await changeStatus(id, to);
        const settledAt = latestVersion.current + 1;
        setMoves((all) => (all[id] === entry ? { ...all, [id]: { ...entry, settledAt } } : all));
        onChanged();
      } catch (err) {
        setMoves((all) => {
          if (all[id] !== entry) return all;
          const rest = { ...all };
          delete rest[id];
          return rest;
        });
        toast.error(errorMessage(err, dict.errors));
      }
    });
  }

  return (
    <div className="relative">
      <BoardScroller leftLabel={t.scrollLeft} rightLabel={t.scrollRight}>
        {columns.map((status) => (
          <BoardColumn
            key={status}
            dict={dict}
            lang={lang}
            status={status}
            search={search}
            filters={filters.params}
            version={version}
            moves={moves}
            selection={selection}
            onTotal={onTotal}
            onMove={move}
            onOpen={onOpen}
          />
        ))}
      </BoardScroller>
      {nothing && (
        <div
          role="status"
          className="absolute inset-x-4 top-1/3 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-col items-center gap-3 rounded-2xl border border-line bg-background px-6 py-5 text-center text-sm shadow-lg"
        >
          <p className="text-muted">{t.noMatch}</p>
          <Button variant="outline" size="sm" onClick={filters.clear}>
            {t.clearFilters}
          </Button>
        </div>
      )}
    </div>
  );
}
