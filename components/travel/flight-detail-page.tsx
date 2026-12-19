"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { formatFlightTime, formatKg } from "./format";
import type { Flight, Ticket, TravelDict } from "./types";

/** One flight: its totals (the capacity view) and the travelers on it. */
export function FlightDetailPage({
  dict,
  lang,
  id,
}: {
  dict: TravelDict;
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
      cell: (r) => <span className="font-medium">{r.traveler.name}</span>,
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
  ];

  const stats = flight && [
    { label: t.travelers, value: String(flight.travelers) },
    { label: t.ourPieces, value: `${flight.piecesMine}/${flight.piecesTotal}` },
    { label: t.capacity, value: formatKg(flight.capacityKg, lang) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link href={`/${lang}/flights`} className="text-sm text-muted hover:underline">
          {t.back}
        </Link>
        {flight && (
          <>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              <span dir="ltr">{flight.flightNumber}</span> · {flight.originCity} →{" "}
              {flight.destinationCity}
            </h1>
            <p className="text-sm text-muted">
              {flight.airline.name} · {formatFlightTime(flight.departsAt, lang)} →{" "}
              {formatFlightTime(flight.arrivesAt, lang)}
            </p>
          </>
        )}
      </header>
      {error && <Alert>{error}</Alert>}
      {stats && (
        <dl className="grid gap-3 sm:grid-cols-3">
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
        dict={dict.table}
        emptyTitle={t.noTravelers}
      />
    </div>
  );
}
