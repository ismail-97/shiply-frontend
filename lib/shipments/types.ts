import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { PriceUnit } from "@/lib/money/types";
import type { MasterDict } from "@/components/master/types";

export type ShipmentsDict = MasterDict &
  Pick<
    Dictionary,
    | "shipments"
    | "status"
    | "payment"
    | "flights"
    | "money"
    | "files"
    | "chat"
    | "goods"
    | "tickets"
    | "travelers"
    | "customers"
    | "categories"
  >;

export type BackendStatus =
  "drafted" | "prepared" | "on_way" | "arrived" | "ready_to_deliver" | "delivered";

export type PaymentState = "unpaid" | "partial" | "paid";

export interface FlightInfo {
  id: string;
  airlineName: string;
  flightNumber: string;
  originCity: string;
  destinationCity: string;
  departsAt: string;
  arrivesAt: string;
}

export interface LegOption {
  id: string;
  travelerName: string;
  flight: FlightInfo;
  capacityKg: number;
  loadKg: number;
}

export interface ShipmentItem {
  id: string;
  categoryId: string;
  categoryName: string;
  description: string | null;
  quantity: number;
  weightKg: number;
}

/** Bought and resold; the price is of one piece or kg, in the shipment's `goodsCurrency`. */
export interface ShipmentGoods {
  id: string;
  productId: string;
  productName: string;
  unit: PriceUnit;
  quantity: number;
  /** Of the whole line. */
  weightKg: number | null;
  price: number;
}

export interface Delivery {
  countryCode: string | null;
  city: string | null;
  line: string | null;
  phone: string | null;
}

/** A team member working on a shipment; `id` is their user id. */
export interface Assignee {
  id: string;
  name: string;
}

/** On a shipment they come with their picture. */
export interface ShipmentAssignee extends Assignee {
  avatarUrl: string | null;
}

export interface Shipment {
  id: string;
  number: number;
  status: BackendStatus;
  paymentStatus: PaymentState;
  /** An invoice exists, so items, customer and price are fixed. */
  priceLocked: boolean;
  customer: { id: string; name: string };
  leg: LegOption;
  assignees: ShipmentAssignee[];
  delivery: Delivery;
  notes: string | null;
  /** Who wrote `notes`, when known. */
  notesBy: string | null;
  items: ShipmentItem[];
  goods: ShipmentGoods[];
  /** Set while there are goods. */
  goodsCurrency: string | null;
  /** Items, goods and costs together, discounts and fees included; `total` is null while a price is missing. */
  price: { currency: string; total: number | null };
  weightKg: number;
  createdAt: string;
  archivedAt: string | null;
  history?: {
    from: BackendStatus | null;
    to: BackendStatus;
    changedAt: string;
    changedBy: string;
  }[];
}

export interface PortalShipment {
  id: string;
  number: number;
  status: BackendStatus;
  paymentStatus: PaymentState;
  flight: FlightInfo;
  delivery: Delivery;
  items: Omit<ShipmentItem, "id" | "categoryId">[];
  goods: Pick<ShipmentGoods, "productName" | "unit" | "quantity" | "weightKg">[];
  weightKg: number;
  createdAt: string;
  history?: { status: BackendStatus; changedAt: string }[];
}
