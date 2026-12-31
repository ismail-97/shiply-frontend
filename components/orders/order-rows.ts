import type { Amount, Product } from "@/components/goods/types";
import { amountOf, isQuantity, toQuantity } from "@/components/goods/unit";
import type { StockLot } from "@/components/stock/types";
import { minorFactor } from "@/components/travel/format";
import { authedApi } from "@/lib/auth/session";
import type { PriceUnit } from "@/lib/money/types";
import type { Paginated } from "@/lib/pagination";
import type { Order } from "./types";

/** Stock an order can take from; `available` includes what the order being edited already holds. */
export interface Lot {
  id: string;
  unit: PriceUnit;
  ticket: StockLot["ticket"];
  price: Amount | null;
  available: number;
}

/** One product at one price, from one lot or several. */
export interface OrderRow {
  key: string;
  productId: string;
  productName: string;
  /** Null while they load. Oldest first. */
  lots: Lot[] | null;
  unit: PriceUnit;
  quantity: string;
  /** What each lot gives, by lot id. */
  taken: Record<string, string>;
  price: string;
  /** The product's own usual price, for lots that suggest none. */
  usual: Amount | null;
}

export const emptyRow = (): OrderRow => ({
  key: crypto.randomUUID(),
  productId: "",
  productName: "",
  lots: null,
  unit: "unit",
  quantity: "",
  taken: {},
  price: "",
  usual: null,
});

const typed = (minor: number, currency: string) => String(minor / minorFactor(currency));

/** Stock without a ticket is from before the system was used, so it is older than any other. */
const age = (lot: Lot) => lot.ticket?.flight.arrivesAt ?? "";

/** The stock there is of a product, with what `order` holds of it counted as free. */
export async function loadLots(productId: string, order: Order | null): Promise<Lot[]> {
  const { items } = await authedApi<Paginated<StockLot>>(
    `/stock?state=available&productId=${productId}&limit=100&sort=created`,
  );
  const lots: Lot[] = items.map(({ id, unit, ticket, price, remaining }) => ({
    ...{ id, unit, ticket, price },
    available: remaining,
  }));
  for (const line of order?.lines ?? []) {
    if (line.product.id !== productId) continue;
    const lot = lots.find((l) => l.id === line.stockLotId);
    if (lot) lot.available = toQuantity(String(lot.available + line.quantity));
    else
      lots.push({
        ...{ id: line.stockLotId, unit: line.unit, ticket: line.ticket, price: null },
        available: line.quantity,
      });
  }
  return lots.sort((a, b) => (age(a) < age(b) ? -1 : age(a) > age(b) ? 1 : 0));
}

/** The lots counted the way the row is; a product may have changed from pieces to kg. */
export const lotsOf = (row: OrderRow) => (row.lots ?? []).filter((l) => l.unit === row.unit);

export const availableOf = (row: OrderRow) =>
  toQuantity(String(lotsOf(row).reduce((sum, l) => sum + l.available, 0)));

/** The price suggested for a row, when there is one in this currency. */
function suggested(row: OrderRow, currency: string): string {
  const offers = [...lotsOf(row).map((l) => l.price), row.usual];
  const offer = offers.find((p) => p?.currency === currency);
  return offer ? typed(offer.amount, currency) : "";
}

export const withProduct = (row: OrderRow, product: Product | undefined): OrderRow => ({
  ...emptyRow(),
  key: row.key,
  ...(product && { productId: product.id, productName: product.name, usual: product.price }),
});

export function withLots(row: OrderRow, lots: Lot[], currency: string): OrderRow {
  const next = { ...row, lots, unit: lots[0]?.unit ?? row.unit };
  return { ...next, price: suggested(next, currency) };
}

/** An amount typed for one currency means nothing in another. */
export const withCurrency = (row: OrderRow, currency: string): OrderRow => ({
  ...row,
  price: suggested(row, currency),
});

/** Takes the quantity from the oldest stock first. */
export function withQuantity(row: OrderRow, quantity: string): OrderRow {
  let rest = toQuantity(quantity) || 0;
  const taken: Record<string, string> = {};
  for (const lot of lotsOf(row)) {
    const part = Math.min(rest, lot.available);
    if (part <= 0) continue;
    taken[lot.id] = String(part);
    rest = toQuantity(String(rest - part));
  }
  return { ...row, quantity, taken };
}

export const withUnit = (row: OrderRow, unit: PriceUnit, currency: string): OrderRow =>
  withCurrency({ ...row, unit, quantity: "", taken: {} }, currency);

/** The person chose the stock themselves; the quantity follows. */
export function withTaken(row: OrderRow, lotId: string, part: string): OrderRow {
  const taken = { ...row.taken, [lotId]: part };
  const sum = Object.values(taken).reduce((n, v) => n + (Number(v) || 0), 0);
  return { ...row, taken, quantity: String(toQuantity(String(sum))) };
}

const partsOf = (row: OrderRow) =>
  Object.entries(row.taken).filter(([, part]) => part !== "" && Number(part) !== 0);

export type RowProblem = "incomplete" | "notWhole" | "notEnough";

export function problemOf(row: OrderRow): RowProblem | null {
  if (!row.productId || !row.lots || !(Number(row.price) > 0) || !(Number(row.quantity) > 0))
    return "incomplete";
  const parts = partsOf(row);
  const fits = parts.every(
    ([id, part]) => Number(part) <= (row.lots!.find((l) => l.id === id)?.available ?? 0),
  );
  // More was asked for than all the stock gives.
  const given = parts.reduce((sum, [, part]) => sum + Number(part), 0);
  if (!fits || toQuantity(String(given)) < toQuantity(row.quantity)) return "notEnough";
  return parts.every(([, part]) => isQuantity(part, row.unit))
    ? null
    : row.unit === "unit"
      ? "notWhole"
      : "incomplete";
}

export const toLines = (row: OrderRow, currency: string) =>
  partsOf(row).map(([stockLotId, part]) => ({
    stockLotId,
    quantity: toQuantity(part),
    price: Math.round(Number(row.price) * minorFactor(currency)),
  }));

/** Added up as the server does, lot by lot. */
export const totalOf = (rows: OrderRow[], currency: string) =>
  rows
    .flatMap((r) => toLines(r, currency))
    .reduce((sum, l) => sum + (amountOf(l.price, l.quantity) || 0), 0);

/** The rows of a saved order: its lines of one product at one price belong together. */
export async function toRows(order: Order): Promise<OrderRow[]> {
  const rows = new Map<string, OrderRow>();
  for (const line of order.lines) {
    const { product, unit, price, stockLotId, quantity } = line;
    const key = `${product.id}:${unit}:${price}`;
    const row = rows.get(key) ?? {
      ...emptyRow(),
      ...{ key, productId: product.id, productName: product.name, unit },
      price: typed(price, order.currency),
    };
    rows.set(
      key,
      withTaken(row, stockLotId, String(Number(row.taken[stockLotId] ?? 0) + quantity)),
    );
  }
  return Promise.all(
    [...rows.values()].map(async (r) => ({ ...r, lots: await loadLots(r.productId, order) })),
  );
}
