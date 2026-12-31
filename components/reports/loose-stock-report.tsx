"use client";

import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { useApiResource } from "@/hooks/use-api-resource";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { format } from "@/lib/i18n/format";
import { Profit } from "./profit";
import {
  formatMonth,
  type LooseStockMonth,
  type LooseStockTotals,
  type Money,
  type ReportsDict,
} from "./types";

/** Stock that came without a ticket belongs to no trip, so its profit is counted here. */
export function LooseStockReport({
  dict,
  lang,
  money,
}: {
  dict: ReportsDict;
  lang: string;
  money: Money;
}) {
  const t = dict.reports;
  const query = usePaginatedQuery<LooseStockMonth>({ path: "/reports/stock" });
  const { data, error } = useApiResource<{ totals: LooseStockTotals }>(
    "/reports/stock?limit=1",
    dict.errors,
  );
  const totals = data?.totals;
  const columns: Column<LooseStockMonth>[] = [
    {
      key: "month",
      header: t.month,
      cell: (r) => (
        <>
          <span className="font-medium">{formatMonth(r.month, lang)}</span>
          {r.incomplete > 0 && (
            <span className="block text-xs text-danger">
              {format(t.noRate, { count: r.incomplete })}
            </span>
          )}
        </>
      ),
    },
    {
      key: "revenue",
      header: t.revenue,
      cell: (r) => (
        <>
          {money(r.revenue)}
          {r.collected < r.revenue && (
            <span className="block text-xs text-muted">
              {format(t.collectedShort, { amount: money(r.collected) })}
            </span>
          )}
        </>
      ),
    },
    { key: "costs", header: t.stockCosts, cell: (r) => money(r.costs) },
    { key: "losses", header: t.stockLosses, cell: (r) => money(r.losses) },
    { key: "profit", header: t.profit, cell: (r) => <Profit value={r.profit} money={money} /> },
  ];

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-sm text-muted">{t.looseHint}</p>
      {error && <Alert>{error}</Alert>}
      {totals && (
        <>
          {totals.incomplete > 0 && (
            <Alert tone="info">{format(t.noRate, { count: totals.incomplete })}</Alert>
          )}
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-background p-4">
              <dt className="text-sm text-muted">{t.looseProfit}</dt>
              <dd className="text-xl tabular-nums">
                <Profit value={totals.profit} money={money} />
              </dd>
            </div>
            <div className="rounded-xl border border-line bg-background p-4">
              <dt className="text-sm text-muted">{t.stockOpen}</dt>
              <dd className="text-xl font-semibold tabular-nums">{money(totals.openCosts)}</dd>
            </div>
          </dl>
        </>
      )}
      <DataTable
        columns={columns}
        query={query}
        getRowId={(r) => r.month}
        rowTitle={(r) => formatMonth(r.month, lang)}
        dict={dict.table}
        emptyTitle={t.emptyLoose}
        hideSearch
      />
    </div>
  );
}
