import { PaymentsPage } from "@/components/money/payments-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/payments">) {
  const { lang, dict } = await loadPage(params);
  return (
    <PaymentsPage
      lang={lang}
      dict={{ errors: dict.errors, table: dict.table, money: dict.money }}
    />
  );
}
