"use client";

import { useState } from "react";
import { formatQuantity } from "@/components/goods/unit";
import { CostsSection } from "@/components/money/costs-section";
import { formatFlightTime, formatMoney } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { DetailList } from "@/components/ui/detail-list";
import { useApiResource } from "@/hooks/use-api-resource";
import { format } from "@/lib/i18n/format";
import type { ReportsDict, TripDetail as Trip } from "./types";

export function TripDetail({
  dict,
  lang,
  ticketId,
  onChanged,
}: {
  dict: ReportsDict;
  lang: string;
  ticketId: string;
  onChanged: () => void;
}) {
  const t = dict.reports;
  const [version, setVersion] = useState(0);
  const { data: trip, error } = useApiResource<Trip>(
    `/reports/tickets/${ticketId}`,
    dict.errors,
    version,
  );
  if (error) return <Alert>{error}</Alert>;
  if (!trip) return null;
  const money = (minor: number, currency = trip.baseCurrency) => formatMoney(minor, currency, lang);

  const hasStock = trip.stock.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {trip.route} · {formatFlightTime(trip.departsAt, lang)}
      </p>
      {trip.missing.length > 0 && (
        <Alert tone="info">{trip.missing.map((m) => t.missing[m]).join(" ")}</Alert>
      )}
      {trip.profit !== null && trip.stockOpenCosts > 0 && (
        <Alert tone="info">{format(t.notFinalHint, { amount: money(trip.stockOpenCosts) })}</Alert>
      )}
      <DetailList
        items={[
          { label: t.revenue, value: money(trip.revenue) },
          ...(trip.goodsRevenue > 0
            ? [{ label: t.fromGoods, value: money(trip.goodsRevenue) }]
            : []),
          ...(hasStock ? [{ label: t.fromStock, value: money(trip.stockRevenue) }] : []),
          { label: t.collected, value: money(trip.collected) },
          {
            label: t.ticketShare,
            value: trip.missing.includes("NO_COST") ? null : money(trip.ticketShare),
          },
          { label: t.goodsCosts, value: money(trip.goodsCosts) },
          ...(hasStock
            ? [
                { label: t.stockCosts, value: money(trip.stockCosts) },
                { label: t.stockLosses, value: money(trip.stockLosses) },
              ]
            : []),
          { label: t.shipmentCosts, value: money(trip.shipmentCosts) },
          { label: t.otherCosts, value: money(trip.otherCosts) },
          { label: t.profit, value: trip.profit === null ? null : money(trip.profit) },
        ]}
      />

      <section className="rounded-xl border border-line bg-background p-4 text-sm">
        <h2 className="mb-2 font-semibold">{t.shipments}</h2>
        {trip.items.length === 0 && <p className="text-muted">{t.noShipments}</p>}
        <ul className="divide-y divide-line">
          {trip.items.map((s) => (
            <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-medium">
                #{s.number} · {s.customerName}
              </span>
              <span className="text-muted">
                {s.invoiced?.total != null
                  ? format(t.invoiced, {
                      total: money(s.invoiced.total, s.invoiced.currency),
                      paid: money(s.invoiced.paid, s.invoiced.currency),
                    })
                  : s.estimate?.total != null
                    ? format(t.estimate, {
                        total: money(s.estimate.total, s.estimate.currency),
                      })
                    : dict.money.noPrice}
                {s.costs > 0 && ` · ${format(t.spent, { amount: money(s.costs) })}`}
              </span>
            </li>
          ))}
        </ul>
        {trip.awaiting > 0 && <p className="mt-2 text-xs text-muted">{t.notCounted}</p>}
      </section>

      {hasStock && (
        <section
          aria-label={t.stock}
          className="rounded-xl border border-line bg-background p-4 text-sm"
        >
          <h2 className="mb-2 font-semibold">{t.stock}</h2>
          <ul className="divide-y divide-line">
            {trip.stock.map((s) => {
              const quantity = (n: number) => formatQuantity(n, s.unit, lang);
              const parts = [
                s.sold > 0 &&
                  format(t.stockSold, { quantity: quantity(s.sold), amount: money(s.revenue) }),
                s.lost > 0 && format(t.stockLost, { quantity: quantity(s.lost) }),
                s.open > 0 && format(t.stockLeft, { quantity: quantity(s.open) }),
                s.unpaid > 0 && format(t.stockUnpaid, { quantity: quantity(s.unpaid) }),
              ];
              return (
                <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span className="font-medium">
                    {s.productName} {quantity(s.quantity)}
                  </span>
                  <span className="text-muted">{parts.filter(Boolean).join(" · ")}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <CostsSection
        dict={dict}
        lang={lang}
        title={dict.money.costs}
        path={`/tickets/${ticketId}/costs`}
        onChanged={() => {
          setVersion((v) => v + 1);
          onChanged();
        }}
      />
    </div>
  );
}
