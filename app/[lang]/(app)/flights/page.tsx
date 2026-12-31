import { RoleSwitch } from "@/components/auth/role-switch";
import { PortalFlightsPage } from "@/components/portal/portal-flights-page";
import { FlightsPage } from "@/components/travel/flights-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/flights">) {
  const { lang, dict } = await loadPage(params);
  const portalDict = {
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
  };
  const staff = (
    <FlightsPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        files: dict.files,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        flights: dict.flights,
        tickets: dict.tickets,
        travelers: dict.travelers,
        chat: dict.chat,
        money: dict.money,
        goods: dict.goods,
        shipments: dict.shipments,
        stock: dict.stock,
      }}
    />
  );
  return (
    <RoleSwitch staff={staff} customer={<PortalFlightsPage lang={lang} dict={portalDict} />} />
  );
}
