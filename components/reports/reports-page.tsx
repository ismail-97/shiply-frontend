"use client";

import { useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { formatFlightTime, formatMoney } from "@/components/travel/format";
import { useApiResource } from "@/hooks/use-api-resource";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { LooseStockReport } from "./loose-stock-report";
import { Profit } from "./profit";
import { TripDetail } from "./trip-detail";
import {
  formatMonth,
  type Money,
  type MonthReport,
  type ReportsDict,
  type Totals,
  type TripReport,
} from "./types";

export function ReportsPage({ dict, lang }: { dict: ReportsDict; lang: string }) {
  const t = dict.reports;
  const [view, setView] = useState<"months" | "trips" | "looseStock">("months");
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const money: Money = (minor) =>
    settings ? formatMoney(minor, settings.baseCurrency, lang) : "…";

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <div
          role="group"
          aria-label={t.title}
          className="flex gap-0.5 rounded-xl border border-line bg-background p-1"
        >
          {(["months", "trips", "looseStock"] as const).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={cn(
                "h-8 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                view === id
                  ? "bg-accent-soft text-accent-text"
                  : "text-muted hover:bg-surface hover:text-foreground",
              )}
            >
              {t[id]}
            </button>
          ))}
        </div>
      </header>

      {view === "months" && <Months dict={dict} lang={lang} money={money} />}
      {view === "trips" && <Trips dict={dict} lang={lang} money={money} />}
      {view === "looseStock" && <LooseStockReport dict={dict} lang={lang} money={money} />}
    </div>
  );
}

/** The money columns both reports share. */
function totalColumns<T extends Totals>(
  t: ReportsDict["reports"],
  money: Money,
  profit: (row: T) => number | null,
): Column<T>[] {
  return [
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
          {r.awaiting > 0 && (
            <span className="block text-xs text-muted">
              {format(t.awaiting, { count: r.awaiting })}
            </span>
          )}
        </>
      ),
    },
    { key: "ticketShare", header: t.ticketShare, cell: (r) => money(r.ticketShare) },
    { key: "goodsCosts", header: t.goodsCosts, cell: (r) => money(r.goodsCosts) },
    {
      key: "stockCosts",
      header: t.stockCosts,
      cell: (r) => (
        <>
          {money(r.stockCosts)}
          {r.stockLosses > 0 && (
            <span className="block text-xs text-muted">
              {format(t.lostShort, { amount: money(r.stockLosses) })}
            </span>
          )}
        </>
      ),
    },
    { key: "shipmentCosts", header: t.shipmentCosts, cell: (r) => money(r.shipmentCosts) },
    { key: "otherCosts", header: t.otherCosts, cell: (r) => money(r.otherCosts) },
    {
      key: "profit",
      header: t.profit,
      cell: (r) => {
        const value = profit(r);
        return (
          <>
            <Profit value={value} money={money} />
            {value !== null && r.stockOpenCosts > 0 && (
              <span className="block text-xs text-muted">
                {format(t.notFinal, { amount: money(r.stockOpenCosts) })}
              </span>
            )}
          </>
        );
      },
    },
  ];
}

function Trips({ dict, lang, money }: { dict: ReportsDict; lang: string; money: Money }) {
  const t = dict.reports;
  const query = usePaginatedQuery<TripReport>({
    path: "/reports/tickets",
    initialSort: { sort: "departs", order: "desc" },
  });
  const columns: Column<TripReport>[] = [
    {
      key: "trip",
      header: t.trip,
      sortKey: "departs",
      cell: (r) => (
        <>
          <span className="font-medium">{r.travelerName}</span>
          <span className="block text-xs text-muted">
            {r.route} · {formatFlightTime(r.departsAt, lang)}
          </span>
          {r.missing.length > 0 && (
            <span className="block text-xs text-danger">
              {r.missing.map((m) => t.missing[m]).join(" ")}
            </span>
          )}
        </>
      ),
    },
    // A trip missing its ticket figures shows what is known and no profit.
    ...totalColumns<TripReport>(t, money, (r) => r.profit),
  ];

  return (
    <DataTable
      columns={columns}
      query={query}
      getRowId={(r) => r.ticketId}
      rowTitle={(r) => r.travelerName}
      renderDetail={(r) => (
        <TripDetail
          key={r.ticketId}
          dict={dict}
          lang={lang}
          ticketId={r.ticketId}
          onChanged={query.refetch}
        />
      )}
      dict={dict.table}
      emptyTitle={t.emptyTrips}
      toolbar={
        <label className="flex items-center gap-2 text-sm">
          {t.month}
          <input
            type="month"
            value={query.filters.month ?? ""}
            onChange={(e) => query.setFilter("month", e.target.value || undefined)}
            className="h-9 rounded-lg border border-line bg-background px-2 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
          />
        </label>
      }
    />
  );
}

function Months({ dict, lang, money }: { dict: ReportsDict; lang: string; money: Money }) {
  const t = dict.reports;
  const query = usePaginatedQuery<MonthReport>({ path: "/reports/months" });
  const columns: Column<MonthReport>[] = [
    {
      key: "month",
      header: t.month,
      cell: (r) => (
        <>
          <span className="font-medium">{formatMonth(r.month, lang)}</span>
          <span className="block text-xs text-muted">
            {format(t.tripCount, { count: r.trips })}
          </span>
          {r.incomplete > 0 && (
            <span className="block text-xs text-danger">
              {format(t.leftOut, { count: r.incomplete })}
            </span>
          )}
          {r.open > 0 && (
            <span className="block text-xs text-muted">
              {format(t.openTrips, { count: r.open })}
            </span>
          )}
        </>
      ),
    },
    ...totalColumns<MonthReport>(t, money, (r) => r.profit),
  ];

  return (
    <DataTable
      columns={columns}
      query={query}
      getRowId={(r) => r.month}
      rowTitle={(r) => formatMonth(r.month, lang)}
      dict={dict.table}
      emptyTitle={t.emptyMonths}
      hideSearch
    />
  );
}
