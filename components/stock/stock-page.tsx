"use client";

import { useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { formatQuantity, perUnit } from "@/components/goods/unit";
import type { Amount } from "@/components/goods/types";
import { formatKg, formatMoney } from "@/components/travel/format";
import { Button } from "@/components/ui/button";
import { DetailList } from "@/components/ui/detail-list";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { format } from "@/lib/i18n/format";
import { flightLine } from "@/lib/shipments/format";
import { ProductBadges } from "./product-badges";
import { StockActions } from "./stock-actions";
import { StockForm } from "./stock-form";
import { StockLosses } from "./stock-losses";
import {
  STOCK_STATES,
  type StockDict,
  type StockLot,
  type StockWeight,
  type StockedProduct,
} from "./types";

/** Everything bought without a customer: on the way, here, or gone. */
export function StockPage({ dict, lang }: { dict: StockDict; lang: string }) {
  const t = dict.stock;
  const query = usePaginatedQuery<StockLot>({
    path: "/stock",
    initialSort: { sort: "created", order: "desc" },
  });
  const [changes, setChanges] = useState(0);
  const { data: weight } = useApiResource<StockWeight>("/stock/weight", dict.errors, changes);
  const { data: products } = useApiResource<StockedProduct[]>(
    "/stock/products",
    dict.errors,
    changes,
  );
  const changed = () => {
    query.refetch();
    setChanges((n) => n + 1);
  };
  const [adding, setAdding] = useState(false);
  const each = (a: Amount, lot: StockLot) =>
    `${formatMoney(a.amount, a.currency, lang)} ${perUnit(dict.money, lot.unit)}`;
  const source = (lot: StockLot) =>
    lot.ticket ? `${lot.ticket.travelerName} · ${flightLine(lot.ticket.flight, lang)}` : t.noTicket;

  const columns: Column<StockLot>[] = [
    {
      key: "product",
      header: dict.goods.product,
      sortKey: "product",
      cell: (r) => <span className="font-medium">{r.product.name}</span>,
    },
    { key: "left", header: t.left, cell: (r) => formatQuantity(r.remaining, r.unit, lang) },
    { key: "bought", header: t.bought, cell: (r) => formatQuantity(r.quantity, r.unit, lang) },
    { key: "state", header: t.state, cell: (r) => t[r.state] },
    { key: "cost", header: dict.goods.costShort, cell: (r) => each(r.cost, r) },
    { key: "from", header: t.from, cell: source },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <Button onClick={() => setAdding(true)}>{t.new}</Button>
      </header>

      {weight && (
        <section
          aria-label={t.weightNow}
          className="rounded-xl border border-line bg-background p-4"
        >
          <p className="text-sm text-muted">{t.weightNow}</p>
          <p className="text-2xl font-semibold tabular-nums">{formatKg(weight.weightKg, lang)}</p>
          {weight.unweighedPieces > 0 && (
            <p className="text-sm text-muted">
              {format(t.unweighed, { count: weight.unweighedPieces })}
            </p>
          )}
        </section>
      )}
      {products && <ProductBadges dict={dict} lang={lang} products={products} />}

      <DataTable
        columns={columns}
        query={query}
        getRowId={(r) => r.id}
        rowTitle={(r) => r.product.name}
        renderActions={(r, close) => (
          <StockActions
            dict={dict}
            lang={lang}
            lot={r}
            onChanged={changed}
            onRemoved={() => {
              close();
              changed();
            }}
          />
        )}
        renderDetail={(r) => (
          <>
            <DetailList
              items={[
                { label: t.state, value: t[r.state] },
                { label: t.left, value: formatQuantity(r.remaining, r.unit, lang) },
                { label: t.bought, value: formatQuantity(r.quantity, r.unit, lang) },
                { label: t.sold, value: formatQuantity(r.sold, r.unit, lang) },
                {
                  label: dict.goods.lineWeight,
                  value: r.weightKg === null ? null : formatKg(r.weightKg, lang),
                },
                { label: dict.goods.costShort, value: each(r.cost, r) },
                {
                  label: t.totalCost,
                  value: formatMoney(r.cost.baseAmount, r.cost.baseCurrency, lang),
                },
                { label: dict.goods.priceShort, value: r.price && each(r.price, r) },
                { label: t.from, value: source(r) },
              ]}
            />
            <StockLosses dict={dict} lang={lang} lot={r} onChanged={changed} />
          </>
        )}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <Select
            aria-label={t.state}
            className="h-9 w-auto"
            value={query.filters.state ?? ""}
            onChange={(e) => query.setFilter("state", e.target.value || undefined)}
          >
            <option value="">{t.all}</option>
            {STOCK_STATES.map((s) => (
              <option key={s} value={s}>
                {t[s]}
              </option>
            ))}
          </Select>
        }
      />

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
              onDone={() => {
                setAdding(false);
                changed();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
