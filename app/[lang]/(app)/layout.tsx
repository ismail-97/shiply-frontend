import { AppHeader } from "@/components/app-header";
import { AuthGuard } from "@/components/auth/auth-guard";
import { loadPage } from "../page-data";

export default async function AppLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, dict } = await loadPage(params);
  return (
    <AuthGuard lang={lang} loadingLabel={dict.common.loading}>
      <AppHeader lang={lang} dict={{ common: dict.common, dashboard: dict.dashboard, roles: dict.roles }} />
      <main className="flex-1">{children}</main>
    </AuthGuard>
  );
}
