import { BaggageTypesPage } from "@/components/master/baggage-types-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/baggage-types">) {
  const { dict } = await loadPage(params);
  return (
    <BaggageTypesPage
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        baggageTypes: dict.baggageTypes,
      }}
    />
  );
}
