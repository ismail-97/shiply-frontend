import { ReportsPage } from "@/components/reports/reports-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/reports">) {
  const { lang, dict } = await loadPage(params);
  return (
    <ReportsPage
      lang={lang}
      dict={{
        reports: dict.reports,
        money: dict.money,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
      }}
    />
  );
}
