"use client";

import { toast } from "sonner";
import { errorMessage } from "@/lib/errors";
import { STATUSES } from "@/lib/shipments/status";
import type { BackendStatus, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { BoardColumn } from "./board-column";
import { BoardScroller } from "./board-scroller";
import { changeStatus } from "./change-status";

export function ShipmentsBoard({
  dict,
  lang,
  search,
  version,
  onChanged,
  onOpen,
}: {
  dict: ShipmentsDict;
  lang: string;
  search: string;
  version: number;
  onChanged: () => void;
  onOpen: (shipment: Shipment) => void;
}) {
  async function move(id: string, status: BackendStatus) {
    try {
      await changeStatus(id, status);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <BoardScroller leftLabel={dict.shipments.scrollLeft} rightLabel={dict.shipments.scrollRight}>
      {STATUSES.map((status) => (
        <BoardColumn
          key={`${status}|${search}`}
          dict={dict}
          lang={lang}
          status={status}
          search={search}
          version={version}
          onChanged={onChanged}
          onMove={(id, next) => void move(id, next)}
          onOpen={onOpen}
        />
      ))}
    </BoardScroller>
  );
}
