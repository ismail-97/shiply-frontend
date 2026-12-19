import type { ShipmentItem } from "@/lib/shipments/types";

export interface ItemRow {
  key: string;
  categoryId: string;
  categoryName: string;
  description: string;
  quantity: string;
  weightKg: string;
}

export interface Category {
  id: string;
  name: string;
}

export const emptyItem = (): ItemRow => ({
  key: crypto.randomUUID(),
  categoryId: "",
  categoryName: "",
  description: "",
  quantity: "1",
  weightKg: "",
});

export const toItemRows = (items: ShipmentItem[]): ItemRow[] =>
  items.map((i) => ({
    key: i.id,
    categoryId: i.categoryId,
    categoryName: i.categoryName,
    description: i.description ?? "",
    quantity: String(i.quantity),
    weightKg: String(i.weightKg),
  }));

export const isValidItem = (i: ItemRow) =>
  i.categoryId !== "" &&
  Number.isInteger(Number(i.quantity)) &&
  Number(i.quantity) >= 1 &&
  Number(i.weightKg) > 0;
