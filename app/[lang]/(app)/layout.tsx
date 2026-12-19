import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/shell/app-shell";
import { loadPage } from "../page-data";

export default async function AppLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, dict } = await loadPage(params);
  return (
    <AuthGuard lang={lang} loadingLabel={dict.common.loading}>
      <AppShell
        lang={lang}
        dict={{ common: dict.common, nav: dict.nav, shell: dict.shell, roles: dict.roles }}
      >
        {children}
      </AppShell>
    </AuthGuard>
  );
}
