import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/auth-guard";
import { AppShell } from "@/components/shell/app-shell";
import { loadPage } from "../page-data";

export default async function AppLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, dict } = await loadPage(params);
  // The guard and shell read the path, which dynamic routes only know per request.
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">{dict.common.loading}</p>}>
      <AuthGuard lang={lang} loadingLabel={dict.common.loading}>
        <AppShell
          lang={lang}
          dict={{ common: dict.common, nav: dict.nav, shell: dict.shell, roles: dict.roles }}
        >
          {children}
        </AppShell>
      </AuthGuard>
    </Suspense>
  );
}
