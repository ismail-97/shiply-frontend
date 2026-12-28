import type { Line } from "@/components/goods/calculate";
import type { GoodsCost, GoodsCosts, Product } from "@/components/goods/types";
import { toRate, type RateValue } from "@/components/money/rate-field";
import { minorFactor } from "@/components/travel/format";
import type { Rate } from "@/lib/money/types";
import type { ShipmentGoods } from "@/lib/shipments/types";

export interface GoodsRow {
  key: string;
  /** The saved line this is; missing for a new one. */
  id?: string;
  productId: string;
  productName: string;
  quantity: string;
  /** Of the whole line. */
  weightKg: string;
  /** The product's own weight, which fills in the line's until someone types another. */
  pieceKg: number | null;
  price: string;
  cost: string;
  /** Null follows the company's currency. */
  costCurrency: string | null;
  savedCost: GoodsCost | null;
  savedProductId: string | null;
}

/** One rate per currency for all the lines bought in it. */
export type Rates = Record<string, RateValue>;

export const pairOf = (currency: string, base: string) => `${currency}:${base}`;

export const emptyGoods = (): GoodsRow => ({
  key: crypto.randomUUID(),
  productId: "",
  productName: "",
  quantity: "1",
  weightKg: "",
  pieceKg: null,
  price: "",
  cost: "",
  costCurrency: null,
  savedCost: null,
  savedProductId: null,
});

const typed = (minor: number, currency: string) => String(minor / minorFactor(currency));
const minorOf = (text: string, currency: string) =>
  Math.round(Number(text) * minorFactor(currency));

export function toGoodsRows(
  goods: ShipmentGoods[],
  currency: string | null,
  costs: GoodsCosts | null,
): GoodsRow[] {
  return goods.map((g) => {
    const cost = costs?.lines.find((l) => l.id === g.id)?.cost ?? null;
    return {
      key: g.id,
      id: g.id,
      productId: g.productId,
      productName: g.productName,
      quantity: String(g.quantity),
      weightKg: g.weightKg === null ? "" : String(g.weightKg),
      pieceKg: null,
      price: typed(g.price, currency!),
      cost: cost ? typed(cost.amount, cost.currency) : "",
      costCurrency: cost?.currency ?? null,
      savedCost: cost,
      savedProductId: g.productId,
    };
  });
}

/** The rates the saved lines were converted at, so opening them changes nothing. */
export function savedRates(costs: GoodsCosts | null): Rates {
  const rates: Rates = {};
  for (const { cost } of costs?.lines ?? [])
    if (cost?.rate && cost.baseCurrency === costs!.baseCurrency)
      rates[pairOf(cost.currency, cost.baseCurrency)] ??= {
        ...{ from: cost.rate.from, to: cost.rate.to },
        value: String(cost.rate.rate),
      };
  return rates;
}

const lineWeight = (pieceKg: number, quantity: string) => {
  const kg = Math.round(pieceKg * Number(quantity) * 100) / 100;
  return kg > 0 ? String(kg) : "";
};

export const withQuantity = (row: GoodsRow, quantity: string): GoodsRow => ({
  ...row,
  quantity,
  ...(row.pieceKg !== null && { weightKg: lineWeight(row.pieceKg, quantity) }),
});

/** Fills the line in with the product's usual figures. */
export function withProduct(
  row: GoodsRow,
  product: Product | undefined,
  currency: string | undefined,
): GoodsRow {
  if (!product) return { ...row, productId: "", productName: "" };
  const { cost, price } = product;
  return {
    ...row,
    productId: product.id,
    productName: product.name,
    pieceKg: product.weightKg,
    weightKg: product.weightKg === null ? "" : lineWeight(product.weightKg, row.quantity),
    price: price && price.currency === currency ? typed(price.amount, currency) : "",
    cost: cost ? typed(cost.amount, cost.currency) : "",
    costCurrency: cost?.currency ?? null,
  };
}

export const isValidGoods = (r: GoodsRow) =>
  r.productId !== "" &&
  Number.isInteger(Number(r.quantity)) &&
  Number(r.quantity) >= 1 &&
  r.price !== "" &&
  Number(r.price) >= 0 &&
  Number(r.weightKg) >= 0 &&
  Number(r.cost) >= 0;

interface Context {
  /** What the goods are sold in. */
  currency: string;
  base: string;
  rates: Rates;
  /** The rates as they were when the form opened. */
  initialRates: Rates;
}

/** The cost as it stands in the form, or null while none is entered. */
function costOf(row: GoodsRow, { base, rates, initialRates }: Context) {
  if (row.cost === "") return { cost: null, changed: row.savedCost !== null, missingRate: false };
  const currency = row.costCurrency ?? base;
  const amount = minorOf(row.cost, currency);
  const pair = pairOf(currency, base);
  const saved = row.savedCost;
  const before = initialRates[pair];
  const now = rates[pair];
  const sameRate =
    currency === base || (before?.value === now?.value && before?.from === now?.from);
  if (saved && saved.amount === amount && saved.currency === currency && sameRate)
    return { cost: { amount, currency, rate: saved.rate }, changed: false, missingRate: false };
  const rate: Rate | null = currency === base ? null : toRate(now);
  return {
    cost: { amount, currency, rate },
    changed: true,
    missingRate: currency !== base && !rate,
  };
}

export const lacksRate = (rows: readonly GoodsRow[], context: Context) =>
  rows.some((r) => costOf(r, context).missingRate);

export const toLine = (row: GoodsRow, context: Context): Line => ({
  quantity: Number(row.quantity) || 0,
  price: minorOf(row.price, context.currency) || 0,
  cost: costOf(row, context).cost,
});

/** The request body. A cost goes along only when it changed here, and for roles that may see it. */
export function toGoodsBody(rows: readonly GoodsRow[], context: Context, seesCosts: boolean) {
  return {
    currency: context.currency,
    lines: rows.map((r) => {
      const { cost, changed } = costOf(r, context);
      return {
        ...(r.id && { id: r.id }),
        productId: r.productId,
        quantity: Number(r.quantity),
        weightKg: Math.round(Number(r.weightKg) * 100) / 100 || null,
        price: minorOf(r.price, context.currency),
        // The server drops the cost of a line whose product changed, so then it is sent too.
        ...(seesCosts && (changed || r.productId !== r.savedProductId) && { cost }),
      };
    }),
  };
}
