import { Suspense } from "react";
import { RoleSwitch } from "@/components/auth/role-switch";
import { PortalShipmentPage } from "@/components/portal/portal-shipment-page";
import { ShipmentDetailPage } from "@/components/shipments/shipment-detail-page";
import { loadPage } from "../../../page-data";

type Params = PageProps<"/[lang]/shipments/[id]">["params"];

async function ShipmentDetail({ params }: { params: Params }) {
  const { lang, dict } = await loadPage(params);
  const { id } = await params;
  const props = {
    lang,
    id,
    dict: {
      common: dict.common,
      errors: dict.errors,
      files: dict.files,
      chat: dict.chat,
      validation: dict.validation,
      table: dict.table,
      master: dict.master,
      flights: dict.flights,
      shipments: dict.shipments,
      status: dict.status,
      payment: dict.payment,
      money: dict.money,
      goods: dict.goods,
      tickets: dict.tickets,
      travelers: dict.travelers,
      customers: dict.customers,
      categories: dict.categories,
    },
  };
  return (
    <RoleSwitch
      staff={<ShipmentDetailPage key={id} {...props} />}
      customer={<PortalShipmentPage key={id} {...props} />}
    />
  );
}

// The id is only known per request, so it streams in under the static shell.
export default function Page({ params }: PageProps<"/[lang]/shipments/[id]">) {
  return (
    <Suspense>
      <ShipmentDetail params={params} />
    </Suspense>
  );
}
