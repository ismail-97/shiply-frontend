"use client";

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
}: {
  lang: Locale;
  dict: ShellDict;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const state = useSession();
  const role = state.status === "authenticated" ? state.session.role : "";
  const items = role ? navFor(role) : [];

  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <Link
        href={`/${lang}/dashboard`}
        onClick={onNavigate}
        className="flex items-center gap-2.5 px-2 text-lg font-semibold tracking-tight text-white"
      >
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-lg bg-[#4C7DFF] text-sm font-bold text-white"
        >
          S
        </span>
        {dict.common.appName}
      </Link>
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
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                active
                  ? "bg-white/12 text-white"
                  : "text-sidebar-foreground hover:bg-white/8 hover:text-white",
              )}
            >
              <Icon aria-hidden className="size-[18px] shrink-0" />
              {dict.nav[key]}
            </Link>
          );
        })}
      </nav>
      {state.status === "authenticated" && (
        <p className="mt-auto rounded-lg bg-white/6 px-3 py-2.5 text-xs leading-relaxed">
          {dict.shell.signedInAs}{" "}
          <span className="font-medium text-white">
            {dict.roles[role as keyof ShellDict["roles"]] ?? role}
          </span>
        </p>
      )}
    </div>
  );
}
