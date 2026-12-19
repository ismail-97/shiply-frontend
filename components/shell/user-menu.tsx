"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout, useSession } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import type { ShellDict } from "./types";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function UserMenu({ lang, dict }: { lang: Locale; dict: ShellDict }) {
  const state = useSession();
  const router = useRouter();
  if (state.status !== "authenticated") return null;
  const { user, role } = state.session;

  async function onLogout() {
    await logout();
    router.replace(`/${lang}/login`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={dict.shell.account}
        className="grid size-9 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {initials(user.fullName)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-0.5 normal-case">
          <span className="text-sm font-semibold text-foreground">{user.fullName}</span>
          <span className="font-normal">{user.email}</span>
          <span className="font-normal">
            {dict.roles[role as keyof ShellDict["roles"]] ?? role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLogout}>
          <LogOut aria-hidden className="size-4" />
          {dict.common.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
