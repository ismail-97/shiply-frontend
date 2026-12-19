"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import { navFor } from "@/lib/nav";
import { cn } from "@/lib/utils";
import type { ShellDict } from "./types";

export function SidebarContent({
  lang,
  dict,
  onNavigate,
  collapsed = false,
  onToggle,
}: {
  lang: Locale;
  dict: ShellDict;
  onNavigate?: () => void;
  /** Icons only. */
  collapsed?: boolean;
  /** Shows the collapse button; the mobile drawer has none. */
  onToggle?: () => void;
}) {
  const pathname = usePathname();
  const state = useSession();
  const role = state.status === "authenticated" ? state.session.role : "";
  const items = role ? navFor(role) : [];
  const toggleLabel = collapsed ? dict.shell.expandSidebar : dict.shell.collapseSidebar;
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <div className={cn("flex items-center justify-between gap-2", collapsed && "flex-col gap-3")}>
        <Link
          href={`/${lang}/dashboard`}
          onClick={onNavigate}
          aria-label={dict.common.appName}
          className="flex items-center gap-2.5 px-1 text-lg font-semibold tracking-tight text-white"
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#4C7DFF] text-sm font-bold text-white"
          >
            S
          </span>
          {!collapsed && dict.common.appName}
        </Link>
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={toggleLabel}
            title={toggleLabel}
            className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <ToggleIcon aria-hidden className="size-[18px] rtl:-scale-x-100" />
          </button>
        )}
      </div>
      <nav aria-label={dict.shell.mainNavigation} className="flex flex-col gap-0.5">
        {items.map(({ key, path, icon: Icon }) => {
          const href = `/${lang}${path}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={key}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? dict.nav[key] : undefined}
              title={collapsed ? dict.nav[key] : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                active
                  ? "bg-white/12 text-white"
                  : "text-sidebar-foreground hover:bg-white/8 hover:text-white",
              )}
            >
              <Icon aria-hidden className="size-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{dict.nav[key]}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        {state.status === "authenticated" && !collapsed && (
          <p className="rounded-lg bg-white/6 px-3 py-2.5 text-xs leading-relaxed">
            {dict.shell.signedInAs}{" "}
            <span className="font-medium text-white">
              {dict.roles[role as keyof ShellDict["roles"]] ?? role}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
