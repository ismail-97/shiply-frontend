"use client";

import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { formatFlightTime } from "@/components/travel/format";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import type { FlightInfo, ShipmentsDict } from "@/lib/shipments/types";

export function PortalFlightsPage({ dict, lang }: { dict: ShipmentsDict; lang: string }) {
  const t = dict.flights;
  const query = usePaginatedQuery<FlightInfo>({
    path: "/portal/flights",
    initialFilters: { when: "upcoming" },
  });

  const columns: Column<FlightInfo>[] = [
    {
      key: "flight",
      header: t.flight,
      cell: (r) => (
        <span className="font-medium">
          <span dir="ltr">{r.flightNumber}</span>
          <span className="block text-xs font-normal text-muted">{r.airlineName}</span>
        </span>
      ),
    },
    { key: "route", header: t.route, cell: (r) => `${r.originCity} → ${r.destinationCity}` },
    { key: "departs", header: t.departs, cell: (r) => formatFlightTime(r.departsAt, lang) },
    { key: "arrives", header: t.arrives, cell: (r) => formatFlightTime(r.arrivesAt, lang) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted">{dict.shipments.myFlightsSubtitle}</p>
      </header>
      <DataTable
        columns={columns}
        query={query}
        rowTitle={(r) => r.flightNumber}
        getRowId={(r) => r.id}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <Select
            aria-label={t.when}
            className="h-9 w-40"
            value={query.filters.when ?? "upcoming"}
            onChange={(e) => query.setFilter("when", e.target.value)}
          >
            <option value="upcoming">{t.upcoming}</option>
            <option value="past">{t.past}</option>
          </Select>
        }
      />
    </div>
  );
}
