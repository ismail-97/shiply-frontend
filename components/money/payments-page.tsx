"use client";

import { formatLocalDay } from "@/lib/dates";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { formatMoney } from "@/components/travel/format";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import type { Payment } from "@/lib/money/types";

type Dict = Pick<Dictionary, "errors" | "table" | "money">;

export function PaymentsPage({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.money;
  const query = usePaginatedQuery<Payment>({
    path: "/payments",
    initialSort: { sort: "created", order: "desc" },
  });
  const title = (p: Payment) => `#${p.shipment.number} · ${p.shipment.customerName}`;

  const columns: Column<Payment>[] = [
    { key: "date", header: t.date, sortKey: "paid", cell: (p) => formatLocalDay(p.paidOn, lang) },
    {
      key: "shipment",
      header: t.shipment,
      cell: (p) => <span className="font-medium">{title(p)}</span>,
    },
    {
      key: "amount",
      header: t.amount,
      cell: (p) => (
        <span className={p.voided ? "text-muted line-through" : undefined}>
          {formatMoney(p.amount, p.currency, lang)}
        </span>
      ),
    },
    {
      key: "settled",
      header: t.settled,
      cell: (p) => formatMoney(p.invoiceAmount, p.invoiceCurrency, lang),
    },
    { key: "by", header: t.by, cell: (p) => p.createdBy },
    { key: "state", header: t.state, cell: (p) => (p.voided ? t.isVoided : t.valid) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.paymentsTitle}</h1>
        <p className="text-sm text-muted">{t.paymentsSubtitle}</p>
      </header>
      <DataTable
        columns={columns}
        query={query}
        rowTitle={title}
        getRowId={(p) => p.id}
        dict={dict.table}
        emptyTitle={t.noPayments}
        hideSearch
      />
    </div>
  );
}
