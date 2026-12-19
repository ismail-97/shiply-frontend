export type PriceUnit = "kg" | "unit";

export interface QuoteLine {
  categoryId: string | null;
  categoryName: string;
  description: string | null;
  quantity: number;
  weightKg: number;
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
