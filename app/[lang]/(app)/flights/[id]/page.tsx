import { Suspense } from "react";
import { FlightDetailPage } from "@/components/travel/flight-detail-page";
import { loadPage } from "../../../page-data";

async function FlightDetail({ params }: { params: PageProps<"/[lang]/flights/[id]">["params"] }) {
  const { lang, dict } = await loadPage(params);
  const { id } = await params;
  return (
    <FlightDetailPage
      key={id}
      lang={lang}
      id={id}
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
}

// The id is only known per request, so it streams in under the static shell.
export default function Page({ params }: PageProps<"/[lang]/flights/[id]">) {
  return (
    <Suspense>
      <FlightDetail params={params} />
    </Suspense>
  );
}
