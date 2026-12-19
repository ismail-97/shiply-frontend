import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { SidebarContent } from "./sidebar-nav";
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
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 bg-sidebar text-sidebar-foreground md:block">
        <SidebarContent lang={lang} dict={dict} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar lang={lang} dict={dict} />
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
