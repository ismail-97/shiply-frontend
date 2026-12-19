import { GuestOnly } from "@/components/auth/guest-only";
import { SignupForm } from "@/components/auth/signup-form";
import { loadPage } from "../../page-data";

export default async function SignupPage({ params }: PageProps<"/[lang]/signup">) {
  const { lang, dict } = await loadPage(params);
  return (
    <GuestOnly lang={lang} loadingLabel={dict.common.loading}>
      <SignupForm
        lang={lang}
        dict={{
          common: dict.common,
          errors: dict.errors,
          validation: dict.validation,
          signup: dict.signup,
        }}
      />
    </GuestOnly>
  );
}
