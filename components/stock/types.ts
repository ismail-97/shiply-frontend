import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { Amount, GoodsCost } from "@/components/goods/types";
import type { MasterDict } from "@/components/master/types";
import type { PriceUnit } from "@/lib/money/types";
import type { FlightInfo } from "@/lib/shipments/types";

export type StockDict = MasterDict & Pick<Dictionary, "goods" | "money" | "shipments" | "stock">;

export const STOCK_STATES = ["on_way", "available", "finished"] as const;
export type StockState = (typeof STOCK_STATES)[number];

export const LOSS_REASONS = ["expired", "damaged", "missing"] as const;
export type LossReason = (typeof LOSS_REASONS)[number];

export interface StockLoss {
  id: string;
  quantity: number;
  reason: LossReason;
  note: string | null;
  createdBy: string;
  createdAt: string;
}

/** Goods bought before anyone ordered them. Owner and admin only. */
export interface StockLot {
  id: string;
  product: { id: string; name: string };
  unit: PriceUnit;
  /** Null for stock that came without a ticket in the system. */
  ticket: { id: string; legId: string; travelerName: string; flight: FlightInfo } | null;
  state: StockState;
  quantity: number;
  /** Taken by orders, paid or not. */
  sold: number;
  remaining: number;
  weightKg: number | null;
  price: Amount | null;
  /** `amount` is of one piece or kg, `baseAmount` of all that was bought. */
  cost: GoodsCost;
  losses: StockLoss[];
  arrivedAt: string | null;
  createdAt: string;
}

/** Of everything here right now. */
export interface StockWeight {
  weightKg: number;
  /** Pieces here with no weight entered, left out of `weightKg`. */
  unweighedPieces: number;
}

/** Of one piece or kg, over all the lots of a product. */
export interface AmountRange {
  currency: string;
  min: number;
  max: number;
}

/** What is here right now of one product. */
export interface StockedProduct {
  id: string;
  name: string;
  unit: PriceUnit;
  quantity: number;
  cost: AmountRange[];
  /** Empty when nobody suggested one. */
  price: AmountRange[];
}

/** A flight of a ticket that stock can be put on. */
export interface StockLeg {
  id: string;
  name: string;
}
