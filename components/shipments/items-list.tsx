import type { ReactNode } from "react";
import { formatQuantity } from "@/components/goods/unit";
import { formatKg } from "@/components/travel/format";
import type { PriceUnit } from "@/lib/money/types";
import type { ShipmentItem, ShipmentsDict } from "@/lib/shipments/types";

export function ItemsList({
  dict,
  lang,
  items,
  action,
}: {
  dict: ShipmentsDict;
  lang: string;
  items: (Omit<ShipmentItem, "id" | "categoryId" | "weightKg"> & {
    weightKg: number | null;
    /** Goods may be counted in kg; everything else is in pieces. */
    unit?: PriceUnit;
  })[];
  /** Sits beside the heading. */
  action?: ReactNode;
}) {
  const t = dict.shipments;
  const totalKg = items.reduce((sum, i) => sum + (i.weightKg ?? 0), 0);
  return (
    <section className="rounded-xl border border-line bg-background p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          {t.items} · {formatKg(totalKg, lang)}
        </h2>
        {action}
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{t.noItems}</p>
      ) : (
        <ul className="divide-y divide-line text-sm">
          {items.map((i, index) => (
            <li key={index} className="flex justify-between gap-3 py-2">
              <span>
                <span className="font-medium">{i.categoryName}</span>
                {i.description && <span className="text-muted"> · {i.description}</span>}
              </span>
              <span className="shrink-0">
                {formatQuantity(i.quantity, i.unit ?? "unit", lang)}
                {i.unit !== "kg" && i.weightKg !== null && ` · ${formatKg(i.weightKg, lang)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
