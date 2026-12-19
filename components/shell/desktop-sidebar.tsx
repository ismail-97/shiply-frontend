"use client";

import { useStoredFlag } from "@/hooks/use-stored-flag";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { SidebarContent } from "./sidebar-nav";
import type { ShellDict } from "./types";

export function DesktopSidebar({ lang, dict }: { lang: Locale; dict: ShellDict }) {
  const [collapsed, toggle] = useStoredFlag("shiply.sidebar-collapsed");
  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 overflow-y-auto overflow-x-hidden bg-sidebar text-sidebar-foreground motion-safe:transition-[width] motion-safe:duration-200 md:block",
        collapsed ? "w-16" : "w-52",
      )}
    >
      <SidebarContent lang={lang} dict={dict} collapsed={collapsed} onToggle={toggle} />
    </aside>
  );
}
