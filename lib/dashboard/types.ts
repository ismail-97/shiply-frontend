import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { BackendStatus } from "@/lib/shipments/types";

export type DashboardDict = Pick<Dictionary, "dashboard" | "status" | "payment" | "errors">;

export interface DashboardFlight {
  id: string;
  flightNumber: string;
  airlineName: string;
  originCity: string;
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

/** Still to be paid, per currency, in minor units. */
export interface Owed {
  amounts: { currency: string; amount: number }[];
  /** Shipments left out because something in them has no price. */
  unpriced: number;
}

export interface ToCollect {
  payments: { unpaid: number; partial: number };
  owed: { unpaid: Owed; partial: Owed };
}

/** The amounts to collect at the top level are those of shipments. */
export interface DashboardData extends ToCollect {
  soon: DashboardFlight[];
  recent: DashboardFlight[];
  byStatus: Record<OpenStatus, number>;
  /** Null for those who may not see orders. */
  orders: ToCollect | null;
}
