"use client";

import { useState } from "react";
import { formatQuantity, perUnit } from "@/components/goods/unit";
import { formatMoney } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useApiResource } from "@/hooks/use-api-resource";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { StockActions } from "./stock-actions";
import { StockForm } from "./stock-form";
import type { StockDict, StockLeg, StockLot } from "./types";

/** The stock that came on one ticket. Owner and admin only. */
export function StockSection({
  dict,
  lang,
  ticketId,
  legs,
  onChanged,
}: {
  dict: StockDict;
  lang: string;
  ticketId: string;
  legs: StockLeg[];
  /** Stock fills the bags, so the ticket's load changed too. */
  onChanged: () => void;
}) {
  const t = dict.stock;
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const { data, error } = useApiResource<Paginated<StockLot>>(
    `/stock?ticketId=${ticketId}&limit=100&sort=created`,
    dict.errors,
    version,
  );
  const changed = () => {
    setVersion((v) => v + 1);
    onChanged();
  };

  return (
    <section
      aria-label={t.onTicket}
      className="flex flex-col gap-2 rounded-xl border border-line bg-background p-4 text-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{t.onTicket}</h2>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          {t.new}
        </Button>
      </div>
      <p className="text-xs text-muted">{t.onTicketHint}</p>
      {error && <Alert>{error}</Alert>}
      {data?.items.length === 0 && <p className="text-muted">{t.empty}</p>}
      <ul className="divide-y divide-line">
        {data?.items.map((lot) => (
          <li key={lot.id} className="flex flex-col gap-2 py-3">
            <div>
              <p className="font-medium break-words">{lot.product.name}</p>
              <p className="text-xs text-muted">
                {t[lot.state]} ·{" "}
                {format(t.leftOf, {
                  left: formatQuantity(lot.remaining, lot.unit, lang),
                  total: formatQuantity(lot.quantity, lot.unit, lang),
                })}{" "}
                · {formatMoney(lot.cost.amount, lot.cost.currency, lang)}{" "}
                {perUnit(dict.money, lot.unit)}
              </p>
            </div>
            <StockActions dict={dict} lang={lang} lot={lot} onChanged={changed} />
          </li>
        ))}
      </ul>
      <Dialog open={adding} onOpenChange={setAdding}>
        {adding && (
          <DialogContent
            title={t.new}
            description={t.onTicketHint}
            className="max-h-[90vh] overflow-y-auto"
          >
            <StockForm
              dict={dict}
              lang={lang}
              lot={null}
              legs={legs}
              onDone={() => {
                setAdding(false);
                changed();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
