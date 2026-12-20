import type { ReactNode } from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import type { Locale } from "@/lib/i18n/config";
import { DesktopSidebar } from "./desktop-sidebar";
import { Topbar } from "./topbar";
import type { ShellDict } from "./types";

export function AppShell({
  lang,
  dict,
  children,
}: {
  lang: Locale;
  dict: ShellDict;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-surface">
      <DesktopSidebar lang={lang} dict={dict} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar lang={lang} dict={dict} />
        <main className="flex-1 p-3">
          <RoleGuard lang={lang}>{children}</RoleGuard>
        </main>
      </div>
    </div>
  );
}
