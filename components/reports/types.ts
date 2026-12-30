import type { Dictionary } from "@/app/[lang]/dictionaries";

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
  goodsCosts: number;
}

export interface TripReport extends Totals {
  ticketId: string;
  travelerName: string;
  bookingRef: string | null;
  departsAt: string;
  route: string;
  shipments: number;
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
}

export interface MonthReport extends Totals {
  month: string;
  trips: number;
  incomplete: number;
  profit: number;
}

export const formatMonth = (month: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
