import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { LossReason, StockLot } from "@/components/stock/types";
import type { PriceUnit } from "@/lib/money/types";
import { flightLine } from "@/lib/shipments/format";
import type { ShipmentsDict } from "@/lib/shipments/types";

export type OrdersDict = ShipmentsDict & Pick<Dictionary, "stock" | "orders">;

export const ORDER_STATUSES = ["unpaid", "partial", "paid", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** What becomes of returned goods. */
export type ReturnOutcome = "stock" | LossReason;

/** Goods from one lot of stock. */
export interface OrderLine {
  id: string;
  stockLotId: string;
  product: { id: string; name: string };
  unit: PriceUnit;
  ticket: StockLot["ticket"];
  quantity: number;
  returned: number;
  /** One piece or kg. */
  price: number;
  /** Of what was not returned. */
  amount: number;
}

export interface OrderReturn {
  id: string;
  lineId: string;
  productName: string;
  unit: PriceUnit;
  quantity: number;
  outcome: ReturnOutcome;
  note: string | null;
  createdBy: string;
  createdAt: string;
}

/** Stock sold to a customer. Owner and admin only. */
export interface Order {
  id: string;
  number: number;
  customer: { id: string; name: string };
  currency: string;
  status: OrderStatus;
  note: string | null;
  lines: OrderLine[];
  returns: OrderReturn[];
  total: number;
  paid: number;
  /** Below zero is owed to the customer. */
  balance: number;
  /** Until the first payment or return. */
  editable: boolean;
  createdBy: string;
  createdAt: string;
}

export const sourceName = (ticket: StockLot["ticket"], dict: OrdersDict, lang: string) =>
  ticket ? `${ticket.travelerName} · ${flightLine(ticket.flight, lang)}` : dict.stock.noTicket;
