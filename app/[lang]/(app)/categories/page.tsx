import { CategoriesPage } from "@/components/master/categories-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/categories">) {
  const { dict } = await loadPage(params);
  return (
    <CategoriesPage
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        master: dict.master,
        categories: dict.categories,
      }}
    />
  );
}
