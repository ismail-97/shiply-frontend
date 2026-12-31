import { StockPage } from "@/components/stock/stock-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/stock">) {
  const { dict, lang } = await loadPage(params);
  return (
    <StockPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        goods: dict.goods,
        money: dict.money,
        shipments: dict.shipments,
        stock: dict.stock,
      }}
    />
  );
}
