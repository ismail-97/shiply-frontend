"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { cn } from "@/lib/utils";
import { FlightTemplateForm } from "./flight-template-form";
import type { FlightTemplate, TravelDict } from "./types";

/** The saved flight numbers that fill in a new flight, managed from the Flights page. */
export function FlightTemplatesSection({ dict, lang }: { dict: TravelDict; lang: string }) {
  const t = dict.flights;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FlightTemplate | "new" | null>(null);
  const query = usePaginatedQuery<FlightTemplate>({
    path: "/flight-templates",
    initialSort: { sort: "number", order: "asc" },
    initialFilters: { archived: "active" },
  });

  const dayNote = (f: FlightTemplate) =>
    f.arrivalDayOffset > 0 ? ` (+${f.arrivalDayOffset})` : "";

  const columns: Column<FlightTemplate>[] = [
    {
      key: "number",
      header: t.flight,
      sortKey: "number",
      cell: (f) => (
        <span className={cn("font-medium", f.archivedAt && "text-muted line-through")}>
          <span dir="ltr">{f.flightNumber}</span>
          <span className="block text-xs font-normal text-muted">{f.airline.name}</span>
        </span>
      ),
    },
    { key: "route", header: t.route, cell: (f) => `${f.originCity} → ${f.destinationCity}` },
    {
      key: "times",
      header: t.times,
      cell: (f) => (
        <span dir="ltr">
          {f.departsTime} → {f.arrivesTime}
          {dayNote(f)}
        </span>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 self-start rounded text-start focus-visible:outline-2 focus-visible:outline-accent"
      >
        <ChevronDown
          aria-hidden
          className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
        />
        <span className="text-lg font-semibold">{t.templatesTitle}</span>
      </button>
      {open && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{t.templatesSubtitle}</p>
            <Button size="sm" onClick={() => setEditing("new")}>
              {t.templateNew}
            </Button>
          </div>
          <DataTable
            columns={columns}
            query={query}
            rowTitle={(f) => f.flightNumber}
            renderActions={(f, close) => (
              <RowActions
                dict={dict}
                path="/flight-templates"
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
            emptyTitle={t.templatesEmpty}
            toolbar={
              <ArchivedFilter
                dict={dict.master}
                value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
                onChange={(v) => query.setFilter("archived", v)}
              />
            }
          />
        </>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? t.templateNew : t.templateEdit}
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <FlightTemplateForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              lang={lang}
              template={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
