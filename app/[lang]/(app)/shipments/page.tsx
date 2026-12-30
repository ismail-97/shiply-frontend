import { RoleSwitch } from "@/components/auth/role-switch";
import { PortalShipmentsPage } from "@/components/portal/portal-shipments-page";
import { ShipmentsPage } from "@/components/shipments/shipments-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/shipments">) {
  const { lang, dict } = await loadPage(params);
  const props = {
    lang,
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
      importer: dict.importer,
    },
  };
  return (
    <RoleSwitch
      staff={<ShipmentsPage {...props} />}
      customer={<PortalShipmentsPage {...props} />}
    />
  );
}
