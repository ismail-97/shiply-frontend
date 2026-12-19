"use client";

import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { PaymentBadge, StatusBadge } from "@/components/ui/badge";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { flightLine } from "@/lib/shipments/format";
import { BADGE_KEY } from "@/lib/shipments/status";
import type { PortalShipment, ShipmentsDict } from "@/lib/shipments/types";
import { PortalShipmentDetail } from "./portal-shipment-detail";

export function PortalShipmentsPage({ dict, lang }: { dict: ShipmentsDict; lang: string }) {
  const t = dict.shipments;
  const query = usePaginatedQuery<PortalShipment>({
    path: "/portal/shipments",
    initialSort: { sort: "created", order: "desc" },
  });

  const columns: Column<PortalShipment>[] = [
    {
      key: "number",
      header: t.number,
      cell: (r) => <span className="font-medium">#{r.number}</span>,
    },
    { key: "flight", header: t.flight, cell: (r) => flightLine(r.flight, lang) },
    {
      key: "status",
      header: t.status,
      cell: (r) => (
        <StatusBadge status={BADGE_KEY[r.status]} label={dict.status[BADGE_KEY[r.status]]} />
      ),
    },
    {
      key: "payment",
      header: t.payment,
      cell: (r) => <PaymentBadge status={r.paymentStatus} label={dict.payment[r.paymentStatus]} />,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.myTitle}</h1>
        <p className="text-sm text-muted">{t.mySubtitle}</p>
      </header>
      <DataTable
        columns={columns}
        query={query}
        rowTitle={(r) => `#${r.number}`}
        renderDetail={(r) => <PortalShipmentDetail key={r.id} dict={dict} lang={lang} id={r.id} />}
        getRowId={(r) => r.id}
        dict={dict.table}
        emptyTitle={t.empty}
      />
    </div>
  );
}
