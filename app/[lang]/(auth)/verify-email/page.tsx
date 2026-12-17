import { Suspense } from "react";
import { VerifyEmail } from "@/components/auth/verify-email";
import { loadPage } from "../../page-data";

export default async function VerifyEmailPage({ params }: PageProps<"/[lang]/verify-email">) {
  const { lang, dict } = await loadPage(params);
  return (
    <Suspense fallback={<p className="text-sm">{dict.common.loading}</p>}>
      <VerifyEmail lang={lang} dict={{ verify: dict.verify }} />
    </Suspense>
  );
}
