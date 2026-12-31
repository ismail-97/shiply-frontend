"use client";

import { toast } from "sonner";
import { formatQuantity } from "@/components/goods/unit";
import { RemoveButton } from "@/components/ui/remove-button";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { formatWhen } from "@/lib/shipments/format";
import type { StockDict, StockLot } from "./types";

export function StockLosses({
  dict,
  lang,
  lot,
  onChanged,
}: {
  dict: StockDict;
  lang: string;
  lot: StockLot;
  onChanged: () => void;
}) {
  const t = dict.stock;

  async function remove(id: string) {
    try {
      await authedApi(`/stock/${lot.id}/losses/${id}/archive`, { method: "POST" });
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <section aria-label={t.losses} className="rounded-xl border border-line p-4 text-sm">
      <h2 className="font-semibold">{t.losses}</h2>
      {lot.losses.length === 0 && <p className="mt-1 text-muted">{t.noLosses}</p>}
      <ul className="divide-y divide-line">
        {lot.losses.map((l) => (
          <li key={l.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="font-medium">
                {t[l.reason]} · {formatQuantity(l.quantity, lot.unit, lang)}
              </p>
              <p className="text-xs break-words text-muted">
                {[l.note, l.createdBy, formatWhen(l.createdAt, lang)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <RemoveButton
              words={dict.master}
              label={t.removeLoss}
              name={`${t[l.reason]} · ${formatQuantity(l.quantity, lot.unit, lang)}`}
              onConfirm={() => void remove(l.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
