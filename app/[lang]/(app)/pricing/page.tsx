import { PricingPage } from "@/components/pricing/pricing-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/pricing">) {
  const { lang, dict } = await loadPage(params);
  return (
    <PricingPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        pricing: dict.pricing,
        money: dict.money,
      }}
    />
  );
}
