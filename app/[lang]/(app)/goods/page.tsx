import { GoodsPage } from "@/components/goods/goods-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/goods">) {
  const { dict, lang } = await loadPage(params);
  return (
    <GoodsPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        goods: dict.goods,
        money: dict.money,
      }}
    />
  );
}
