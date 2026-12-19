import { ForgotForm } from "@/components/auth/forgot-form";
import { loadPage } from "../../page-data";

export default async function ForgotPasswordPage({ params }: PageProps<"/[lang]/forgot-password">) {
  const { lang, dict } = await loadPage(params);
  return (
    <ForgotForm
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        forgot: dict.forgot,
      }}
    />
  );
}
