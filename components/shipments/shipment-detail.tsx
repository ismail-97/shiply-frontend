"use client";

import { useState } from "react";
import { formatKg } from "@/components/travel/format";
import { ChatPanel } from "@/components/chat/chat-panel";
import { Attachments } from "@/components/files/attachments";
import { Alert } from "@/components/ui/alert";
import { PaymentBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { PriceSection } from "@/components/money/price-section";
import { format } from "@/lib/i18n/format";
import { useRealtime } from "@/lib/realtime";
import { flightLine, formatWhen } from "@/lib/shipments/format";
import { BADGE_KEY } from "@/lib/shipments/status";
import type { Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { ItemsList } from "./items-list";
import { ShipmentDialog } from "./shipment-dialog";
import { StatusSelect } from "./status-select";

export function ShipmentDetail({
  dict,
  lang,
  id,
  onChanged,
}: {
  dict: ShipmentsDict;
  lang: string;
  id: string;
  /** Tells the list behind a drawer to reload. */
  onChanged?: () => void;
}) {
  const t = dict.shipments;
  const [editing, setEditing] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = () => {
    setVersion((v) => v + 1);
    onChanged?.();
  };
  const { data: shipment, error } = useApiResource<Shipment>(
    `/shipments/${id}`,
    dict.errors,
    version,
  );

  // Someone else changed this shipment.
  useRealtime("shipment:changed", (e) => {
    if (e.shipmentId === id) setVersion((v) => v + 1);
  });

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert>{error}</Alert>}
      {shipment && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                #{shipment.number} · {shipment.customer.name}
              </h2>
              <p className="text-sm text-muted">
                {flightLine(shipment.leg.flight, lang)} · {shipment.leg.travelerName}
              </p>
              <p className="text-sm text-muted">
                {format(t.load, {
                  load: formatKg(shipment.leg.loadKg, lang),
                  capacity: formatKg(shipment.leg.capacityKg, lang),
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PaymentBadge
                status={shipment.paymentStatus}
                label={dict.payment[shipment.paymentStatus]}
              />
              <StatusSelect
                dict={dict}
                id={shipment.id}
                number={shipment.number}
                status={shipment.status}
                onChanged={reload}
              />
              <Button variant="outline" onClick={() => setEditing(true)}>
                {dict.master.edit}
              </Button>
            </div>
          </header>

          {shipment.leg.loadKg > shipment.leg.capacityKg && (
            <Alert tone="info">
              {format(t.overbooked, {
                over: formatKg(shipment.leg.loadKg - shipment.leg.capacityKg, lang),
              })}
            </Alert>
          )}

          <section className="rounded-xl border border-line bg-background p-4 text-sm">
            <h2 className="mb-1 font-semibold">{t.delivery}</h2>
            <p>
              {[shipment.delivery.line, shipment.delivery.city].filter(Boolean).join(", ") || "—"}
            </p>
            <p dir="ltr" className="text-muted rtl:text-end">
              {shipment.delivery.phone}
            </p>
            {shipment.notes && <p className="mt-2 text-muted">{shipment.notes}</p>}
          </section>

          <ItemsList dict={dict} lang={lang} items={shipment.items} totalKg={shipment.weightKg} />

          <PriceSection
            dict={dict}
            lang={lang}
            shipmentId={shipment.id}
            version={version}
            onChanged={reload}
          />

          <Attachments dict={dict} lang={lang} targetType="shipment" targetId={shipment.id} />

          <ChatPanel
            key={shipment.id}
            dict={dict}
            lang={lang}
            targetType="shipment"
            targetId={shipment.id}
          />

          <section className="rounded-xl border border-line bg-background p-4 text-sm">
            <h2 className="mb-2 font-semibold">{t.history}</h2>
            <ol className="flex flex-col gap-1.5">
              {shipment.history?.map((h, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2">
                  <span>{dict.status[BADGE_KEY[h.to]]}</span>
                  <span className="text-muted">
                    {h.changedBy} · {formatWhen(h.changedAt, lang)}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <ShipmentDialog
            dict={dict}
            lang={lang}
            editing={editing ? shipment : null}
            onClose={() => setEditing(false)}
            onSaved={() => {
              setEditing(false);
              reload();
            }}
          />
        </>
      )}
    </div>
  );
}
