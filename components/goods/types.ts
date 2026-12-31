import type { Archivable } from "@/components/master/types";
import type { PriceUnit, Rate } from "@/lib/money/types";

/** Minor units. */
export interface Amount {
  amount: number;
  currency: string;
}

/** Something the company buys and resells. Its cost and price are of one piece or kg. */
export interface Product extends Archivable {
  /** Only sent to roles that may see costs. */
  cost?: Amount | null;
  price: Amount | null;
  unit: PriceUnit;
  /** One piece; null for goods counted in kg. */
  weightKg: number | null;
}

/** What a line of goods cost: `amount` for one piece or kg, `baseAmount` for the whole line. */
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
