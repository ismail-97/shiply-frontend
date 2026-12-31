import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { PriceUnit } from "@/lib/money/types";

export type ReportsDict = Pick<
  Dictionary,
  "reports" | "money" | "errors" | "table" | "master" | "validation"
>;

export type Missing = "NO_COST" | "NO_SHARE" | "NO_RATE" | "NO_GOODS_COST";

/** Amounts are minor units of the company's currency. */
export interface Totals {
  awaiting: number;
  revenue: number;
  collected: number;
  ticketShare: number;
  /** Spent on the tickets themselves. */
  otherCosts: number;
  shipmentCosts: number;
  /** Goods bought for a known customer: what they cost, and what they brought. */
  goodsCosts: number;
  goodsRevenue: number;
  /** Goods sold from the stock. */
  stockRevenue: number;
  stockCosts: number;
  stockLosses: number;
  /** What the goods nobody paid for yet cost. Not in the profit. */
  stockOpenCosts: number;
}

export interface TripReport extends Totals {
  ticketId: string;
  travelerName: string;
  bookingRef: string | null;
  departsAt: string;
  route: string;
  shipments: number;
  /** Some stock is not sold and paid for: the profit will still change. */
  stockOpen: boolean;
  profit: number | null;
  missing: Missing[];
}

export interface TripDetail extends TripReport {
  baseCurrency: string;
  items: {
    id: string;
    number: number;
    customerName: string;
    invoiced: { currency: string; total: number | null; paid: number } | null;
    estimate: { currency: string; total: number | null } | null;
    /** In the company's currency. */
    costs: number;
  }[];
  stock: {
    id: string;
    productName: string;
    unit: PriceUnit;
    quantity: number;
    sold: number;
    lost: number;
    /** Not sold yet, and the part of it that is in unpaid orders. */
    open: number;
    unpaid: number;
    revenue: number;
  }[];
}

export interface MonthReport extends Totals {
  month: string;
  trips: number;
  incomplete: number;
  /** Trips whose stock is not all sold and paid for. */
  open: number;
  profit: number;
}

/** Stock that came without a ticket. */
export interface LooseStock {
  revenue: number;
  collected: number;
  costs: number;
  losses: number;
  profit: number;
  /** Left out because an exchange rate is missing. */
  incomplete: number;
}

export type LooseStockMonth = LooseStock & { month: string };
export type LooseStockTotals = LooseStock & { openCosts: number };

/** Writes minor units in the company's currency. */
export type Money = (minor: number) => string;

export const formatMonth = (month: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
