import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { BackendStatus } from "@/lib/shipments/types";

export type DashboardDict = Pick<Dictionary, "dashboard" | "status" | "payment" | "errors">;

export interface DashboardFlight {
  id: string;
  flightNumber: string;
  airlineName: string;
  originCountry: string;
  originCity: string;
  destinationCountry: string;
  destinationCity: string;
  /** Airport wall-clock time, `YYYY-MM-DDTHH:mm`. */
  departsAt: string;
  travelers: number;
  shipments: number;
  loadKg: number;
  capacityKg: number;
}

/** Delivered shipments are not part of the dashboard. */
export type OpenStatus = Exclude<BackendStatus, "delivered">;

/** In minor units. */
export interface CurrencyAmount {
  currency: string;
  amount: number;
}

/** Still to be paid, per currency. */
export interface Owed {
  amounts: CurrencyAmount[];
  /** Shipments left out because something in them has no price. */
  unpriced: number;
}

export interface ToCollect {
  payments: { unpaid: number; partial: number };
  owed: { unpaid: Owed; partial: Owed };
}

/** What arrived and is neither sold nor lost. */
export interface StockTotals {
  weightKg: number;
  /** Pieces with no weight entered, left out of `weightKg`. */
  unweighedPieces: number;
  cost: CurrencyAmount[];
  /** At the suggested prices. */
  price: CurrencyAmount[];
  /** Stock left out of `price` because it has none. */
  unpriced: number;
}

/** The amounts to collect at the top level are those of shipments. */
export interface DashboardData extends ToCollect {
  soon: DashboardFlight[];
  recent: DashboardFlight[];
  byStatus: Record<OpenStatus, number>;
  /** Null for those who may not see orders. */
  orders: ToCollect | null;
  /** Null for those who may not see stock. */
  stock: StockTotals | null;
}
