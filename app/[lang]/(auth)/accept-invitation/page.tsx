import { Suspense } from "react";
import { AcceptInvitation } from "@/components/auth/accept-invitation";
import { loadPage } from "../../page-data";

export default async function AcceptInvitationPage({
  params,
}: PageProps<"/[lang]/accept-invitation">) {
  const { lang, dict } = await loadPage(params);
  return (
    <Suspense fallback={<p className="text-sm">{dict.common.loading}</p>}>
      <AcceptInvitation
        lang={lang}
        dict={{
          common: dict.common,
          errors: dict.errors,
          validation: dict.validation,
          accept: dict.accept,
          roles: dict.roles,
        }}
      />
    </Suspense>
  );
}
