import { CustomersPage } from "@/components/master/customers-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/customers">) {
  const { lang, dict } = await loadPage(params);
  return (
    <CustomersPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        customers: dict.customers,
        pricing: dict.pricing,
      }}
    />
  );
}
