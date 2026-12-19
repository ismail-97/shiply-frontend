import { TravelersPage } from "@/components/master/travelers-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/travelers">) {
  const { lang, dict } = await loadPage(params);
  return (
    <TravelersPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        files: dict.files,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        travelers: dict.travelers,
      }}
    />
  );
}
