"use client";

import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { UnreadBadge } from "@/components/chat/unread-badge";
import type { StockDict } from "@/components/stock/types";
import { Alert } from "@/components/ui/alert";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { useUnread } from "@/lib/chat/use-unread";
import { errorMessage } from "@/lib/errors";
import { formatFlightTime, formatKg } from "./format";
import { TicketDetails } from "./ticket-details";
import type { Flight, Ticket, TravelDict } from "./types";

/** One flight: its totals (the capacity view) and the travelers on it. */
export function FlightDetail({
  dict,
  lang,
  id,
}: {
  dict: TravelDict & StockDict;
  lang: string;
  id: string;
}) {
  const t = dict.flights;
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const [flight, setFlight] = useState<Flight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = usePaginatedQuery<Ticket>({
    path: "/tickets",
    initialFilters: { flightId: id, archived: "active" },
  });

  const unread = useUnread(
    "ticket",
    query.items.map((i) => i.id),
  );

  useEffect(() => {
    if (!tenantId) return;
    const controller = new AbortController();
    authedApi<Flight>(`/flights/${id}`, { signal: controller.signal })
      .then(setFlight)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(err, dict.errors));
      });
    return () => controller.abort();
  }, [id, tenantId, dict.errors]);

  const legOf = (ticket: Ticket) => ticket.legs.find((l) => l.flight.id === id);

  const columns: Column<Ticket>[] = [
    {
      key: "traveler",
      header: dict.tickets.traveler,
      cell: (r) => (
        <span className="flex items-center gap-1.5 font-medium">
          {r.traveler.name}
          <UnreadBadge count={unread[r.id]} label={dict.chat.unread} />
        </span>
      ),
    },
    { key: "ref", header: dict.tickets.bookingRef, cell: (r) => r.bookingRef ?? "—" },
    {
      key: "bags",
      header: dict.tickets.baggage,
      cell: (r) =>
        legOf(r)
          ?.baggage.map((b) => `${b.name} ${b.piecesMine}/${b.piecesTotal}`)
          .join(", ") || "—",
    },
    {
      key: "capacity",
      header: t.capacity,
      cell: (r) => formatKg(legOf(r)?.capacityKg ?? 0, lang),
    },
    {
      key: "load",
      header: t.loaded,
      cell: (r) => formatKg(legOf(r)?.loadKg ?? 0, lang),
    },
  ];

  const stats = flight && [
    { label: t.travelers, value: String(flight.travelers) },
    { label: t.ourPieces, value: `${flight.piecesMine}/${flight.piecesTotal}` },
    { label: t.capacity, value: formatKg(flight.capacityKg, lang) },
    { label: t.loaded, value: formatKg(flight.loadKg, lang) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        {flight && (
          <>
            <h2 className="text-lg font-semibold tracking-tight">
              <span dir="ltr">{flight.flightNumber}</span> · {flight.originCity} →{" "}
              {flight.destinationCity}
            </h2>
            <p className="text-sm text-muted">
              {flight.airline.name} · {formatFlightTime(flight.departsAt, lang)} →{" "}
              {formatFlightTime(flight.arrivesAt, lang)}
            </p>
          </>
        )}
      </header>
      {error && <Alert>{error}</Alert>}
      {stats && (
        <dl className="grid gap-3 grid-cols-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-line p-4">
              <dt className="text-sm text-muted">{s.label}</dt>
              <dd className="text-2xl font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <DataTable
        columns={columns}
        query={query}
        getRowId={(r) => r.id}
        rowTitle={(r) => r.traveler.name}
        renderDetail={(r) => (
          <TicketDetails dict={dict} lang={lang} ticket={r} onChanged={query.refetch} />
        )}
        dict={dict.table}
        emptyTitle={t.noTravelers}
      />
    </div>
  );
}
