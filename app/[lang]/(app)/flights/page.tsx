import { FlightsPage } from "@/components/travel/flights-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/flights">) {
  const { lang, dict } = await loadPage(params);
  return (
    <FlightsPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        flights: dict.flights,
        tickets: dict.tickets,
      }}
    />
  );
}
