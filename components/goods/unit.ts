import type { Dictionary } from "@/app/[lang]/dictionaries";
import { formatKg } from "@/components/travel/format";
import type { PriceUnit } from "@/lib/money/types";

/** "× 3" for pieces, "2.5 kg" for goods counted in kg. */
export const formatQuantity = (quantity: number, unit: PriceUnit, lang: string) =>
  unit === "kg" ? formatKg(quantity, lang) : `× ${quantity}`;

export const costLabel = (t: Dictionary["goods"], unit: PriceUnit) =>
  unit === "kg" ? t.costKg : t.cost;

export const priceLabel = (t: Dictionary["goods"], unit: PriceUnit) =>
  unit === "kg" ? t.priceKg : t.price;

export const perUnit = (t: Dictionary["money"], unit: PriceUnit) =>
  unit === "kg" ? t.perKg : t.perUnit;

/** The smallest step a quantity can be typed in. */
export const quantityStep = (unit: PriceUnit) => (unit === "kg" ? "0.001" : "1");

export const isQuantity = (text: string, unit: PriceUnit) => {
  const n = Number(text);
  return unit === "kg" ? n >= 0.001 : Number.isInteger(n) && n >= 1;
};

export const toQuantity = (text: string) => Math.round(Number(text) * 1000) / 1000;

/** Minor units for so many pieces or kg, rounded as the backend does. */
export const amountOf = (unitAmount: number, quantity: number) =>
  Math.round((unitAmount * Math.round(quantity * 1000)) / 1000);
