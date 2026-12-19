import { GuestOnly } from "@/components/auth/guest-only";
import { LoginForm } from "@/components/auth/login-form";
import { loadPage } from "../../page-data";

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang, dict } = await loadPage(params);
  return (
    <GuestOnly lang={lang} loadingLabel={dict.common.loading}>
      <LoginForm
        lang={lang}
        dict={{
          common: dict.common,
          errors: dict.errors,
          validation: dict.validation,
          login: dict.login,
          roles: dict.roles,
        }}
      />
    </GuestOnly>
  );
}
