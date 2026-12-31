import { minorFactor } from "@/components/travel/format";
import { amountOf } from "./unit";
import type { Rate } from "@/lib/money/types";

/** Minor units of another currency, at a confirmed rate in either direction. Null without one. */
export function convert(
  minor: number,
  from: string,
  to: string,
  rate: Rate | null | undefined,
): number | null {
  if (from === to) return minor;
  if (!rate) return null;
  const major = minor / minorFactor(from);
  if (rate.from === from && rate.to === to) return Math.round(major * rate.rate * minorFactor(to));
  if (rate.from === to && rate.to === from)
    return Math.round((major / rate.rate) * minorFactor(to));
  return null;
}

export interface Line {
  quantity: number;
  /** One piece or kg, in the currency the goods are sold in. */
  price: number;
  cost: { amount: number; currency: string; rate: Rate | null } | null;
}

/** What the lines sell for, cost and leave, in `currency`. No cost while one is unknown. */
export function totalsOf(lines: readonly Line[], currency: string) {
  let sales = 0;
  let cost: number | null = 0;
  for (const l of lines) {
    sales += amountOf(l.price, l.quantity);
    const own =
      l.cost &&
      convert(amountOf(l.cost.amount, l.quantity), l.cost.currency, currency, l.cost.rate);
    cost = cost === null || own === null ? null : cost + own;
  }
  return { sales, cost, profit: cost === null ? null : sales - cost };
}
