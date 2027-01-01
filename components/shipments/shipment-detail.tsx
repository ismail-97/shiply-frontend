"use client";

import { ArrowRight, Pencil } from "lucide-react";
import { useState } from "react";
import type { GoodsCosts } from "@/components/goods/types";
import { canSeeMoney } from "@/components/travel/types";
import { formatKg } from "@/components/travel/format";
import { ChatPreview } from "@/components/chat/chat-preview";
import { NotesSection } from "@/components/notes/notes-section";
import { Attachments } from "@/components/files/attachments";
import { RowActions } from "@/components/master/row-actions";
import { Alert } from "@/components/ui/alert";
import { PaymentBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiResource } from "@/hooks/use-api-resource";
import { CostsSection } from "@/components/money/costs-section";
import { PriceSection } from "@/components/money/price-section";
import { useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import { useRealtime } from "@/lib/realtime";
import { formatFlightClock, formatWhen, shipmentTitle } from "@/lib/shipments/format";
import { cityName } from "@/lib/travel/cities";
import { BADGE_KEY } from "@/lib/shipments/status";
import type { Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { AssigneeAvatars } from "./assignee-avatars";
import { GoodsList } from "./goods-list";
import { ItemsList } from "./items-list";
import { ShipmentForm } from "./shipment-form";
import { StatusSelect } from "./status-select";

type Part = "items" | "goods" | "delivery";

export function ShipmentDetail({
  dict,
  lang,
  id,
  onChanged,
  onArchived,
  withTitle,
}: {
  dict: ShipmentsDict;
  lang: string;
  id: string;
  /** Tells the list behind a drawer to reload. */
  onChanged?: () => void;
  /** Closes the drawer around it. */
  onArchived?: () => void;
  /** Where no drawer around it names the shipment. */
  withTitle?: boolean;
}) {
  const t = dict.shipments;
  const [editing, setEditing] = useState<"all" | Part | null>(null);
  const [version, setVersion] = useState(0);
  const reload = () => {
    setVersion((v) => v + 1);
    onChanged?.();
  };
  const { data, error, missing } = useApiResource<Shipment>(
    `/shipments/${id}`,
    dict.errors,
    version,
  );

  const session = useSession();
  const seesCosts = session.status === "authenticated" && canSeeMoney(session.session.role);
  const { data: loadedCosts, error: costsError } = useApiResource<GoodsCosts>(
    seesCosts && data?.goods.length ? `/shipments/${id}/goods-costs` : null,
    dict.errors,
    version,
  );
  const costs = seesCosts ? loadedCosts : null;

  // Taken off the shipment while it is open: what was loaded must not stay on screen.
  const shipment = missing ? null : data;

  // Someone else changed this shipment.
  useRealtime("shipment:changed", (e) => {
    if (e.shipmentId === id) setVersion((v) => v + 1);
  });
  useRealtime("shipments:changed", (e) => {
    if (e.shipmentIds.includes(id)) setVersion((v) => v + 1);
  });

  const saved = () => {
    setEditing(null);
    reload();
  };
  const form = (only?: Part) => (
    <ShipmentForm
      dict={dict}
      lang={lang}
      shipment={shipment!}
      only={only}
      costs={costs}
      onCancel={() => setEditing(null)}
      onDone={saved}
    />
  );
  const pencil = (part: Part, label: string) => (
    <Button
      variant="ghost"
      size="icon"
      className="size-8 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text dark:hover:bg-accent-soft"
      aria-label={`${dict.master.edit}: ${label}`}
      title={dict.master.edit}
      onClick={() => setEditing(part)}
    >
      <Pencil aria-hidden className="size-4" />
    </Button>
  );

  return (
    <div className="flex flex-col gap-6">
      {(error ?? costsError) && <Alert>{error ?? costsError}</Alert>}
      {shipment && editing === "all" && (
        <>
          <h2 className="text-lg font-semibold tracking-tight">{t.editTitle}</h2>
          {form()}
        </>
      )}
      {shipment && editing !== "all" && (
        <>
          <RowActions
            dict={dict}
            path="/shipments"
            item={{
              id: shipment.id,
              name: `#${shipment.number}`,
              archivedAt: shipment.archivedAt,
            }}
            onEdit={() => setEditing("all")}
            onArchived={() => {
              reload();
              onArchived?.();
            }}
          />
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {withTitle && (
                <h2 className="text-lg font-semibold tracking-tight">
                  {shipmentTitle(shipment, lang)}
                </h2>
              )}
              <p className="font-medium">
                <span dir="ltr">{shipment.leg.flight.flightNumber}</span> ·{" "}
                {formatFlightClock(shipment.leg.flight.departsAt, lang)}
              </p>
              <p className="flex items-center gap-1.5 text-sm">
                {cityName(shipment.leg.flight.originCity, lang)}
                <ArrowRight aria-hidden className="size-4 text-muted rtl:-scale-x-100" />
                {cityName(shipment.leg.flight.destinationCity, lang)}
              </p>
              <p className="text-sm text-muted">
                {format(t.load, {
                  load: formatKg(shipment.leg.loadKg, lang),
                  capacity: formatKg(shipment.leg.capacityKg, lang),
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AssigneeAvatars dict={dict} assignees={shipment.assignees} />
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
            </div>
          </header>

          {shipment.leg.loadKg > shipment.leg.capacityKg && (
            <Alert tone="info">
              {format(t.overbooked, {
                over: formatKg(shipment.leg.loadKg - shipment.leg.capacityKg, lang),
              })}
            </Alert>
          )}

          <NotesSection
            dict={dict}
            lang={lang}
            targetType="shipment"
            targetId={shipment.id}
            typed={{ text: shipment.notes, by: shipment.notesBy }}
          />

          <ChatPreview
            dict={dict}
            lang={lang}
            targetType="shipment"
            targetId={shipment.id}
            name={shipmentTitle(shipment, lang)}
          />

          {editing === "items" ? (
            <section className="rounded-xl border border-line bg-background p-4">
              {form("items")}
            </section>
          ) : (
            <ItemsList
              dict={dict}
              lang={lang}
              items={shipment.items}
              // A priced shipment's items are fixed.
              action={!shipment.priceLocked && pencil("items", t.items)}
            />
          )}

          {editing === "goods" ? (
            <section className="rounded-xl border border-line bg-background p-4">
              {form("goods")}
            </section>
          ) : (
            (shipment.goods.length > 0 || !shipment.priceLocked) && (
              <GoodsList
                dict={dict}
                lang={lang}
                shipment={shipment}
                costs={costs}
                onChanged={reload}
                onArchived={() => onArchived?.()}
                action={
                  !shipment.priceLocked &&
                  // Editing without the costs at hand would show them as missing.
                  (!seesCosts || costs || shipment.goods.length === 0) &&
                  pencil("goods", dict.goods.title)
                }
              />
            )
          )}

          {seesCosts && (
            <CostsSection
              dict={dict}
              lang={lang}
              title={dict.money.shipmentCosts}
              hint={dict.money.shipmentCostsHint}
              path={`/shipments/${shipment.id}/costs`}
              priceCurrency={shipment.price.currency}
              onChanged={reload}
            />
          )}

          <Attachments dict={dict} lang={lang} targetType="shipment" targetId={shipment.id} />

          <PriceSection
            dict={dict}
            lang={lang}
            shipmentId={shipment.id}
            version={version}
            onChanged={reload}
          />

          <section className="rounded-xl border border-line bg-background p-4 text-sm">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h2 className="font-semibold">{t.delivery}</h2>
              {editing !== "delivery" && pencil("delivery", t.delivery)}
            </div>
            {editing === "delivery" ? (
              form("delivery")
            ) : (
              <>
                <p>
                  {[shipment.delivery.line, shipment.delivery.city].filter(Boolean).join(", ") ||
                    "—"}
                </p>
                <p dir="ltr" className="text-muted rtl:text-end">
                  {shipment.delivery.phone}
                </p>
              </>
            )}
          </section>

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
        </>
      )}
    </div>
  );
}
