import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { MasterDict } from "@/components/master/types";
import type { PriceUnit } from "@/lib/money/types";

export type PricingDict = MasterDict & Pick<Dictionary, "pricing" | "money">;

export interface PriceItem {
  categoryId: string | null;
  categoryName: string | null;
  originCountry: string | null;
  destinationCountry: string | null;
  unit: PriceUnit;
  amount: number;
}

export interface PriceVersion {
  id: string;
  effectiveFrom: string;
  items: PriceItem[];
}

export interface PriceList {
  id: string;
  name: string;
  currency: string;
  isDefault: boolean;
  current: PriceVersion | null;
  archivedAt: string | null;
}
