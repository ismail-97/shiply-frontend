import { AirlinesPage } from "@/components/master/airlines-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/airlines">) {
  const { dict } = await loadPage(params);
  return (
    <AirlinesPage
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        airlines: dict.airlines,
      }}
    />
  );
}
