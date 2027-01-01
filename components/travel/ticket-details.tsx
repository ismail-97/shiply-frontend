"use client";

import { useState } from "react";
import type { ChatDict } from "@/components/chat/chat-dialog";
import { ChatPreview } from "@/components/chat/chat-preview";
import { NotesSection } from "@/components/notes/notes-section";
import { CostsSection } from "@/components/money/costs-section";
import { Attachments } from "@/components/files/attachments";
import { SharePictures } from "@/components/files/share-pictures";
import { loadShipmentPictures } from "@/components/files/shipment-pictures";
import { StockSection } from "@/components/stock/stock-section";
import type { StockDict } from "@/components/stock/types";
import { DetailList } from "@/components/ui/detail-list";
import { formatFlightTime, formatKg, formatMoney } from "./format";
import type { Leg, Ticket, TravelDict } from "./types";

/** Money fields are absent for roles that may not see them, so their rows are left out. */
export function TicketDetails({
  dict,
  lang,
  ticket,
  onChanged,
}: {
  dict: TravelDict & StockDict & ChatDict;
  lang: string;
  ticket: Ticket;
  /** Something that is part of the ticket itself changed. */
  onChanged: () => void;
}) {
  const t = dict.tickets;
  const [moves, setMoves] = useState(0);
  const money = (amount: number | null | undefined) =>
    amount != null && ticket.costCurrency ? formatMoney(amount, ticket.costCurrency, lang) : null;

  const { legs } = ticket;
  const legName = ({ flight: f }: Leg) =>
    `${f.flightNumber} · ${f.originCity} → ${f.destinationCity}`;

  return (
    <div className="flex flex-col gap-4">
      <DetailList
        items={[
          { label: t.traveler, value: ticket.traveler.name },
          { label: t.bookingRef, value: ticket.bookingRef },
          ...(ticket.costAmount !== undefined
            ? [
                { label: t.cost, value: money(ticket.costAmount) },
                { label: t.paidShare, value: money(ticket.paidShareAmount) },
              ]
            : []),
        ]}
      />
      <NotesSection
        key={`notes-${ticket.id}`}
        dict={dict}
        lang={lang}
        targetType="ticket"
        targetId={ticket.id}
        typed={{ text: ticket.notes, by: ticket.notesBy }}
      />
      <ChatPreview
        key={`chat-${ticket.id}`}
        dict={dict}
        lang={lang}
        targetType="ticket"
        targetId={ticket.id}
        name={ticket.traveler.name}
      />
      {legs.map((leg) => (
        <section key={leg.id} className="rounded-xl border border-line p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold">
              <span dir="ltr">{leg.flight.flightNumber}</span> · {leg.flight.originCity} →{" "}
              {leg.flight.destinationCity}
            </h3>
            <SharePictures
              dict={dict}
              load={(signal) => loadShipmentPictures({ ticketLegId: leg.id }, signal)}
            />
          </div>
          <p className="text-muted">
            {formatFlightTime(leg.flight.departsAt, lang)} · {dict.flights.loaded}{" "}
            {formatKg(leg.loadKg, lang)} / {formatKg(leg.capacityKg, lang)}
          </p>
          <ul className="mt-2">
            {leg.baggage.map((b) => (
              <li key={b.id}>
                {b.name} {b.piecesMine}/{b.piecesTotal} · {formatKg(b.maxWeightKg, lang)}
              </li>
            ))}
          </ul>
          <Attachments
            dict={dict}
            lang={lang}
            targetType="ticket"
            targetId={ticket.id}
            leg={{
              id: leg.id,
              others: legs
                .filter((l) => l.id !== leg.id)
                .map((l) => ({ id: l.id, name: legName(l) })),
              version: moves,
              onMoved: () => setMoves((n) => n + 1),
            }}
          />
        </section>
      ))}
      {/* Money fields are only sent to roles that may see them. */}
      {ticket.costAmount !== undefined && (
        <>
          <StockSection
            key={`stock-${ticket.id}`}
            dict={dict}
            lang={lang}
            ticketId={ticket.id}
            legs={legs.map((l) => ({ id: l.id, name: legName(l) }))}
            onChanged={onChanged}
          />
          <CostsSection
            key={ticket.id}
            dict={dict}
            lang={lang}
            title={dict.money.costs}
            path={`/tickets/${ticket.id}/costs`}
          />
        </>
      )}
    </div>
  );
}
