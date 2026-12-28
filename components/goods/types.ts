import type { Archivable } from "@/components/master/types";
import type { Rate } from "@/lib/money/types";

/** Minor units. */
export interface Amount {
  amount: number;
  currency: string;
}

/** Something the company buys and resells. Its figures are of one piece. */
export interface Product extends Archivable {
  /** Only sent to roles that may see costs. */
  cost?: Amount | null;
  price: Amount | null;
  weightKg: number | null;
}

/** What a line of goods cost: `amount` for one piece, `baseAmount` for the whole line. */
export interface GoodsCost extends Amount {
  rate: Rate | null;
  baseAmount: number;
  baseCurrency: string;
}

/** Owner and admin only. */
export interface GoodsCosts {
  baseCurrency: string;
  lines: { id: string; cost: GoodsCost | null }[];
}
