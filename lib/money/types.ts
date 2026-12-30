export type PriceUnit = "kg" | "unit";

export interface QuoteLine {
  /** `goods` were bought to be resold: `categoryName` is the product. */
  kind: "item" | "goods";
  categoryId: string | null;
  categoryName: string;
  description: string | null;
  quantity: number;
  weightKg: number | null;
  unit: PriceUnit | null;
  unitAmount: number | null;
  amount: number | null;
  manual: boolean;
}

export interface Quote {
  currency: string;
  locked: boolean;
  invoiceNumber: number | null;
  lines: QuoteLine[];
  adjustments: { label: string; amount: number }[];
  /** Costs of the shipment, paid on top of the price; null while a rate is missing. */
  charges: { label: string; amount: number | null }[];
  total: number | null;
  paid: number;
  balance: number | null;
}

export interface Rate {
  from: string;
  to: string;
  rate: number;
}

export interface Payment {
  id: string;
  shipment: { id: string; number: number; customerName: string };
  amount: number;
  currency: string;
  invoiceAmount: number;
  invoiceCurrency: string;
  paidOn: string;
  note: string | null;
  createdBy: string;
  voided: { at: string; by: string; reason: string } | null;
}
