import { formatKg } from "@/components/travel/format";
import type { ShipmentItem, ShipmentsDict } from "@/lib/shipments/types";

export function ItemsList({
  dict,
  lang,
  items,
  totalKg,
}: {
  dict: ShipmentsDict;
  lang: string;
  items: Omit<ShipmentItem, "id" | "categoryId">[];
  totalKg: number;
}) {
  const t = dict.shipments;
  return (
    <section className="rounded-xl border border-line bg-background p-4">
      <h2 className="mb-2 text-sm font-semibold">
        {t.items} · {formatKg(totalKg, lang)}
      </h2>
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
                × {i.quantity} · {formatKg(i.weightKg, lang)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
