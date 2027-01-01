"use client";

import { ChatButton } from "@/components/chat/chat-button";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { formatKg } from "@/components/travel/format";
import { PaymentBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Selection } from "@/hooks/use-selection";
import type { ShipmentFiltersState } from "@/hooks/use-shipment-filters";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useUnread } from "@/lib/chat/use-unread";
import { format } from "@/lib/i18n/format";
import { flightLine, shipmentTitle } from "@/lib/shipments/format";
import type { Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { AssigneeAvatars } from "./assignee-avatars";
import { ShipmentDetail } from "./shipment-detail";
import { StatusSelect } from "./status-select";

export function ShipmentsTable({
  dict,
  lang,
  search,
  filters,
  version,
  selection,
}: {
  dict: ShipmentsDict;
  lang: string;
  search: string;
  filters: ShipmentFiltersState;
  /** Bumped by the page after a save, to reload the list. */
  version: number;
  /** Set while shipments are being selected. */
  selection?: Selection;
}) {
  const t = dict.shipments;
  const query = usePaginatedQuery<Shipment>({
    path: "/shipments",
    initialSort: { sort: "created", order: "desc" },
    initialFilters: { archived: "active" },
    refreshKey: version,
    search,
    params: filters.params,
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
      key: "assignees",
      header: t.assignees,
      cell: (r) => <AssigneeAvatars dict={dict} assignees={r.assignees} />,
    },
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
  ];

  return (
    <DataTable
      columns={columns}
      query={query}
      rowTitle={(r) => shipmentTitle(r, lang)}
      renderDetail={(r, close) => (
        <ShipmentDetail
          key={r.id}
          dict={dict}
          lang={lang}
          id={r.id}
          onChanged={query.refetch}
          onArchived={close}
        />
      )}
      getRowId={(r) => r.id}
      dict={dict.table}
      emptyTitle={filters.count ? t.noMatch : t.empty}
      emptyAction={
        filters.count > 0 && (
          <Button variant="outline" size="sm" onClick={filters.clear}>
            {t.clearFilters}
          </Button>
        )
      }
      hideSearch
      selecting={
        selection && {
          selection,
          allLabel: format(t.selectShown, { name: t.title }),
          rowLabel: (r) => format(t.selectOne, { name: `#${r.number} ${r.customer.name}` }),
        }
      }
      toolbar={
        <ArchivedFilter
          dict={dict.master}
          value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
          onChange={(v) => query.setFilter("archived", v)}
        />
      }
    />
  );
}
