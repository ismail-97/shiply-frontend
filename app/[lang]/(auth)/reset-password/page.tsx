import { Suspense } from "react";
import { ResetForm } from "@/components/auth/reset-form";
import { loadPage } from "../../page-data";

export default async function ResetPasswordPage({ params }: PageProps<"/[lang]/reset-password">) {
  const { lang, dict } = await loadPage(params);
  // useSearchParams (the token) needs a Suspense boundary so the rest of the page can prerender.
  return (
    <Suspense fallback={<p className="text-sm">{dict.common.loading}</p>}>
      <ResetForm
        lang={lang}
        dict={{
          common: dict.common,
          errors: dict.errors,
          validation: dict.validation,
          reset: dict.reset,
        }}
      />
    </Suspense>
  );
}
