"use client";

import { PortalFiles } from "@/components/files/portal-files";
import { QuoteCard } from "@/components/money/quote-card";
import { ItemsList } from "@/components/shipments/items-list";
import { Alert } from "@/components/ui/alert";
import { PaymentBadge, StatusBadge } from "@/components/ui/badge";
import { useApiResource } from "@/hooks/use-api-resource";
import { flightLine, formatWhen } from "@/lib/shipments/format";
import { BADGE_KEY } from "@/lib/shipments/status";
import type { Quote } from "@/lib/money/types";
import type { PortalShipment, ShipmentsDict } from "@/lib/shipments/types";

export function PortalShipmentDetail({
  dict,
  lang,
  id,
}: {
  dict: ShipmentsDict;
  lang: string;
  id: string;
}) {
  const t = dict.shipments;
  const { data: shipment, error } = useApiResource<PortalShipment>(
    `/portal/shipments/${id}`,
    dict.errors,
  );
  const { data: quote } = useApiResource<Quote>(`/portal/shipments/${id}/price`, dict.errors);

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert>{error}</Alert>}
      {shipment && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">#{shipment.number}</h2>
              <p className="text-sm text-muted">{flightLine(shipment.flight, lang)}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge
                status={BADGE_KEY[shipment.status]}
                label={dict.status[BADGE_KEY[shipment.status]]}
              />
              <PaymentBadge
                status={shipment.paymentStatus}
                label={dict.payment[shipment.paymentStatus]}
              />
            </div>
          </header>

          <section className="rounded-xl border border-line bg-background p-4 text-sm">
            <h2 className="mb-1 font-semibold">{t.delivery}</h2>
            <p>
              {[shipment.delivery.line, shipment.delivery.city].filter(Boolean).join(", ") || "—"}
            </p>
            <p dir="ltr" className="text-muted rtl:text-end">
              {shipment.delivery.phone}
            </p>
          </section>

          <ItemsList
            dict={dict}
            lang={lang}
            items={[
              ...shipment.items,
              ...shipment.goods.map(({ productName, ...g }) => ({
                ...g,
                categoryName: productName,
                description: null,
              })),
            ]}
          />

          {quote && <QuoteCard dict={dict} lang={lang} quote={quote} />}

          <PortalFiles dict={dict} lang={lang} shipmentId={id} />

          <section className="rounded-xl border border-line bg-background p-4 text-sm">
            <h2 className="mb-2 font-semibold">{t.history}</h2>
            <ol className="flex flex-col gap-1.5">
              {shipment.history?.map((h, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2">
                  <span>{dict.status[BADGE_KEY[h.status]]}</span>
                  <span className="text-muted">{formatWhen(h.changedAt, lang)}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
