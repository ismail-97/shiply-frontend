"use client";

import { ChatButton } from "@/components/chat/chat-button";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { formatKg } from "@/components/travel/format";
import { PaymentBadge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useUnread } from "@/lib/chat/use-unread";
import { flightLine, shipmentTitle } from "@/lib/shipments/format";
import { BADGE_KEY, STATUSES } from "@/lib/shipments/status";
import type { Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { ShipmentDetail } from "./shipment-detail";
import { StatusSelect } from "./status-select";

export function ShipmentsTable({
  dict,
  lang,
  search,
  version,
  onEdit,
}: {
  dict: ShipmentsDict;
  lang: string;
  search: string;
  /** Bumped by the page after a save, to reload the list. */
  version: number;
  onEdit: (shipment: Shipment) => void;
}) {
  const t = dict.shipments;
  const query = usePaginatedQuery<Shipment>({
    path: "/shipments",
    initialSort: { sort: "created", order: "desc" },
    initialFilters: { archived: "active" },
    refreshKey: version,
    search,
  });

  const unread = useUnread(
    "shipment",
    query.items.map((i) => i.id),
  );

  const columns: Column<Shipment>[] = [
    {
      key: "number",
      header: t.number,
      sortKey: "number",
      cell: (r) => (
        <span className="flex items-center gap-1.5 font-medium">
          #{r.number}
          <ChatButton
            dict={dict}
            lang={lang}
            targetType="shipment"
            targetId={r.id}
            name={shipmentTitle(r, lang)}
            unread={unread[r.id]}
          />
        </span>
      ),
    },
    {
      key: "customer",
      header: t.customer,
      cell: (r) => (
        <span className={r.archivedAt ? "text-muted line-through" : undefined}>
          {r.customer.name}
        </span>
      ),
    },
    {
      key: "flight",
      header: t.flight,
      cell: (r) => (
        <>
          {flightLine(r.leg.flight, lang)}
          <span className="block text-xs text-muted">{r.leg.travelerName}</span>
        </>
      ),
    },
    { key: "weight", header: t.weight, cell: (r) => formatKg(r.weightKg, lang) },
    {
      key: "status",
      header: t.status,
      cell: (r) => (
        <StatusSelect
          dict={dict}
          id={r.id}
          number={r.number}
          status={r.status}
          onChanged={query.refetch}
        />
      ),
    },
    {
      key: "payment",
      header: t.payment,
      cell: (r) => <PaymentBadge status={r.paymentStatus} label={dict.payment[r.paymentStatus]} />,
    },
    {
      key: "actions",
      header: dict.master.actions,
      className: "w-12 text-end",
      cell: (r) => (
        <RowActions
          dict={dict}
          path="/shipments"
          item={{ id: r.id, name: `#${r.number}`, archivedAt: r.archivedAt }}
          onEdit={() => onEdit(r)}
          onChanged={query.refetch}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      query={query}
      rowTitle={(r) => shipmentTitle(r, lang)}
      renderDetail={(r) => (
        <ShipmentDetail key={r.id} dict={dict} lang={lang} id={r.id} onChanged={query.refetch} />
      )}
      getRowId={(r) => r.id}
      dict={dict.table}
      emptyTitle={t.empty}
      hideSearch
      toolbar={
        <>
          <Select
            aria-label={t.status}
            className="h-9 w-44"
            value={query.filters.status ?? ""}
            onChange={(e) => query.setFilter("status", e.target.value || undefined)}
          >
            <option value="">{t.allStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {dict.status[BADGE_KEY[s]]}
              </option>
            ))}
          </Select>
          <ArchivedFilter
            dict={dict.master}
            value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
            onChange={(v) => query.setFilter("archived", v)}
          />
        </>
      }
    />
  );
}
