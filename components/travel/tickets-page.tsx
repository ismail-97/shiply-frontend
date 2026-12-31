"use client";

import { useState } from "react";
import { ChatButton } from "@/components/chat/chat-button";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { TicketImport } from "@/components/import/ticket-import";
import type { ImportDict } from "@/components/import/types";
import type { StockDict } from "@/components/stock/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useSession } from "@/lib/auth/session";
import { useUnread } from "@/lib/chat/use-unread";
import { formatFlightTime, formatKg, formatMoney } from "./format";
import { TicketDetails } from "./ticket-details";
import { TicketForm } from "./ticket-form";
import { canImport, canSeeMoney, type Ticket } from "./types";

export function TicketsPage({ dict, lang }: { dict: ImportDict & StockDict; lang: string }) {
  const t = dict.tickets;
  const session = useSession();
  const money = session.status === "authenticated" && canSeeMoney(session.session.role);
  const imports = session.status === "authenticated" && canImport(session.session.role);
  const query = usePaginatedQuery<Ticket>({
    path: "/tickets",
    initialSort: { sort: "created", order: "desc" },
    initialFilters: { archived: "active" },
  });
  const unread = useUnread(
    "ticket",
    query.items.map((i) => i.id),
  );
  const [editing, setEditing] = useState<Ticket | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  const columns: Column<Ticket>[] = [
    {
      key: "traveler",
      header: t.traveler,
      cell: (r) => (
        <span className="flex items-center gap-2">
          <span className={r.archivedAt ? "text-muted line-through" : "font-medium"}>
            {r.traveler.name}
            <span className="block text-xs font-normal text-muted">{r.bookingRef}</span>
          </span>
          <ChatButton
            dict={dict}
            lang={lang}
            targetType="ticket"
            targetId={r.id}
            name={r.traveler.name}
            unread={unread[r.id]}
          />
        </span>
      ),
    },
    {
      key: "legs",
      header: t.flights,
      cell: (r) =>
        r.legs.map((l) => (
          <div key={l.id} className={l.flight.archived ? "text-danger" : undefined}>
            <span dir="ltr">{l.flight.flightNumber}</span> · {l.flight.originCity} →{" "}
            {l.flight.destinationCity} · {formatFlightTime(l.flight.departsAt, lang)}
            {l.flight.archived && ` (${dict.master.archived})`}
          </div>
        )),
    },
    {
      key: "capacity",
      header: dict.flights.capacity,
      cell: (r) => r.legs.map((l) => <div key={l.id}>{formatKg(l.capacityKg, lang)}</div>),
    },
    ...(money
      ? [
          {
            key: "cost",
            header: t.cost,
            cell: (r: Ticket) =>
              r.costAmount != null && r.costCurrency
                ? formatMoney(r.costAmount, r.costCurrency, lang)
                : "—",
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <div className="flex gap-2">
          {imports && (
            <Button variant="outline" onClick={() => setImporting(true)}>
              {dict.importer.button}
            </Button>
          )}
          <Button onClick={() => setEditing("new")}>{t.new}</Button>
        </div>
      </header>

      <DataTable
        columns={columns}
        query={query}
        rowTitle={(r) => r.traveler.name}
        renderDetail={(r) => (
          <TicketDetails dict={dict} lang={lang} ticket={r} onChanged={query.refetch} />
        )}
        renderActions={(r, close) => (
          <RowActions
            dict={dict}
            path="/tickets"
            item={{ id: r.id, name: r.traveler.name, archivedAt: r.archivedAt }}
            onEdit={() => setEditing(r)}
            onArchived={() => {
              close();
              query.refetch();
            }}
          />
        )}
        getRowId={(r) => r.id}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <ArchivedFilter
            dict={dict.master}
            value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
            onChange={(v) => query.setFilter("archived", v)}
          />
        }
      />

      {importing && (
        <TicketImport
          dict={dict}
          lang={lang}
          onClose={() => setImporting(false)}
          onImported={query.refetch}
        />
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? t.new : t.editTitle}
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <TicketForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              lang={lang}
              ticket={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
