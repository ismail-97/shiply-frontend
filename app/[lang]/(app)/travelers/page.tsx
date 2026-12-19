import { TravelersPage } from "@/components/master/travelers-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/travelers">) {
  const { dict } = await loadPage(params);
  return (
    <TravelersPage
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        travelers: dict.travelers,
      }}
    />
  );
}
