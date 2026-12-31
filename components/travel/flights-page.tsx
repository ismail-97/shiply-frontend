"use client";

import { useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import type { StockDict } from "@/components/stock/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { FlightDetail } from "./flight-detail";
import { FlightForm } from "./flight-form";
import { FlightTemplatesSection } from "./flight-templates-section";
import { formatFlightTime, formatKg } from "./format";
import type { Flight, TravelDict } from "./types";

export function FlightsPage({ dict, lang }: { dict: TravelDict & StockDict; lang: string }) {
  const t = dict.flights;
  const query = usePaginatedQuery<Flight>({
    path: "/flights",
    initialSort: { sort: "departs", order: "asc" },
    initialFilters: { archived: "active", when: "upcoming" },
  });
  const [editing, setEditing] = useState<Flight | "new" | null>(null);
  // The open drawer loads its own copy of the flight; a save makes it load again.
  const [saves, setSaves] = useState(0);

  const columns: Column<Flight>[] = [
    {
      key: "number",
      header: t.flight,
      sortKey: "number",
      cell: (f) => (
        <span className="font-medium">
          <span dir="ltr">{f.flightNumber}</span>
          <span className="block text-xs font-normal text-muted">{f.airline.name}</span>
        </span>
      ),
    },
    { key: "route", header: t.route, cell: (f) => `${f.originCity} → ${f.destinationCity}` },
    {
      key: "departs",
      header: t.departs,
      sortKey: "departs",
      cell: (f) => formatFlightTime(f.departsAt, lang),
    },
    { key: "travelers", header: t.travelers, cell: (f) => f.travelers },
    { key: "capacity", header: t.capacity, cell: (f) => formatKg(f.capacityKg, lang) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <Button onClick={() => setEditing("new")}>{t.new}</Button>
      </header>

      <DataTable
        columns={columns}
        query={query}
        rowTitle={(f) => `${f.flightNumber} · ${f.originCity} → ${f.destinationCity}`}
        renderDetail={(f) => (
          <FlightDetail key={`${f.id}:${saves}`} dict={dict} lang={lang} id={f.id} />
        )}
        renderActions={(f, close) => (
          <RowActions
            dict={dict}
            path="/flights"
            item={{ id: f.id, name: f.flightNumber, archivedAt: f.archivedAt }}
            onEdit={() => setEditing(f)}
            onArchived={() => {
              close();
              query.refetch();
            }}
          />
        )}
        getRowId={(f) => f.id}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <>
            <Select
              aria-label={t.when}
              className="h-9 w-auto"
              value={query.filters.when ?? "all"}
              onChange={(e) => query.setFilter("when", e.target.value)}
            >
              <option value="upcoming">{t.upcoming}</option>
              <option value="past">{t.past}</option>
              <option value="all">{dict.master.showAll}</option>
            </Select>
            <ArchivedFilter
              dict={dict.master}
              value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
              onChange={(v) => query.setFilter("archived", v)}
            />
          </>
        }
      />

      <FlightTemplatesSection dict={dict} lang={lang} />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? t.new : t.editTitle}
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <FlightForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              lang={lang}
              flight={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                setSaves((n) => n + 1);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
