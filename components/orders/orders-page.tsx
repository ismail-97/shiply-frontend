"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { formatQuantity } from "@/components/goods/unit";
import { formatMoney } from "@/components/travel/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { formatDay } from "@/lib/shipments/format";
import { OrderBadge } from "./order-badge";
import { OrderDetail } from "./order-detail";
import { OrderForm } from "./order-form";
import { ORDER_STATUSES, type Order, type OrdersDict } from "./types";

/** What was sold from the stock, and who still owes for it. */
export function OrdersPage({ dict, lang }: { dict: OrdersDict; lang: string }) {
  const t = dict.orders;
  // The dashboard links here with a state chosen.
  const asked = useSearchParams().get("status");
  const query = usePaginatedQuery<Order>({
    path: "/orders",
    initialSort: { sort: "created", order: "desc" },
    initialFilters: { status: ORDER_STATUSES.find((s) => s === asked) },
  });
  const [adding, setAdding] = useState(false);

  const columns: Column<Order>[] = [
    { key: "number", header: t.number, cell: (o) => `#${o.number}` },
    {
      key: "customer",
      header: dict.shipments.customer,
      sortKey: "customer",
      cell: (o) => <span className="font-medium">{o.customer.name}</span>,
    },
    {
      key: "goods",
      header: dict.goods.title,
      cell: (o) =>
        o.lines
          .map((l) => `${l.product.name} ${formatQuantity(l.quantity, l.unit, lang)}`)
          .join(", "),
    },
    {
      key: "total",
      header: dict.money.total,
      cell: (o) => formatMoney(o.total, o.currency, lang),
    },
    {
      key: "balance",
      header: dict.money.balance,
      cell: (o) => formatMoney(o.balance, o.currency, lang),
    },
    {
      key: "status",
      header: dict.stock.state,
      cell: (o) => <OrderBadge dict={dict} status={o.status} />,
    },
    {
      key: "date",
      header: dict.money.date,
      sortKey: "created",
      cell: (o) => formatDay(o.createdAt, lang),
    },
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

      <DataTable
        columns={columns}
        query={query}
        getRowId={(o) => o.id}
        rowTitle={(o) => `#${o.number} · ${o.customer.name}`}
        renderDetail={(o) => (
          <OrderDetail key={o.id} dict={dict} lang={lang} row={o} onChanged={query.refetch} />
        )}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <Select
            aria-label={dict.stock.state}
            className="h-9 w-auto"
            value={query.filters.status ?? ""}
            onChange={(e) => query.setFilter("status", e.target.value || undefined)}
          >
            <option value="">{t.all}</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "cancelled" ? t.cancelled : dict.payment[s]}
              </option>
            ))}
          </Select>
        }
      />

      <Dialog open={adding} onOpenChange={setAdding}>
        {adding && (
          <DialogContent
            title={t.new}
            description={t.newHint}
            className="max-h-[90vh] max-w-lg overflow-y-auto"
          >
            <OrderForm
              dict={dict}
              lang={lang}
              order={null}
              onDone={() => {
                setAdding(false);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
