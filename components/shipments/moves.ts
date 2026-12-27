import type { BackendStatus, Shipment } from "@/lib/shipments/types";

/** Cards dropped on another column, by shipment. */
export type Moves = Record<
  string,
  {
    /** As it will be: with its new status. */
    shipment: Shipment;
    /** The first board version loaded after the server confirmed; null until it does. */
    settledAt: number | null;
  }
>;

/** What a column shows: what it loaded, with the moves its data does not include yet. */
export function withMoves(
  status: BackendStatus,
  loaded: { items: Shipment[]; total: number | null; loadedFor: number },
  moves: Moves,
): { items: Shipment[]; total: number | null } {
  const { total, loadedFor } = loaded;
  const pending = Object.values(moves).filter(
    (m) => m.settledAt === null || loadedFor < m.settledAt,
  );
  if (total === null || !pending.length) return { items: loaded.items, total };
  const held = new Set(loaded.items.map((i) => i.id));
  const leaving = new Set(
    pending.filter((m) => m.shipment.status !== status).map((m) => m.shipment.id),
  );
  const staying = loaded.items.filter((i) => !leaving.has(i.id));
  const arriving = pending
    .map((m) => m.shipment)
    .filter((s) => s.status === status && !held.has(s.id));
  return {
    items: [...arriving, ...staying],
    total: total - (loaded.items.length - staying.length) + arriving.length,
  };
}
