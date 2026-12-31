import { TicketsPage } from "@/components/travel/tickets-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/tickets">) {
  const { lang, dict } = await loadPage(params);
  return (
    <TicketsPage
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
        importer: dict.importer,
      }}
    />
  );
}
