"use client";

import { ImagePlus, LogOut, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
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
import { loadOwnAvatar, removeOwnAvatar, saveOwnAvatar, useOwnAvatar } from "@/lib/profile";
import type { ShellDict } from "./types";

export function UserMenu({ lang, dict }: { lang: Locale; dict: ShellDict }) {
  const state = useSession();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const own = useOwnAvatar();
  const userId = state.status === "authenticated" ? state.session.user.id : null;
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    // Without it the initials stay.
    loadOwnAvatar(userId, controller.signal).catch(() => undefined);
    return () => controller.abort();
  }, [userId]);
  if (state.status !== "authenticated") return null;
  const { user, role } = state.session;
  const avatarUrl = own?.userId === user.id ? own.avatarUrl : null;
  const change = (work: Promise<void>) =>
    void work.catch(() => toast.error(dict.shell.pictureFailed));

  async function onLogout() {
    await logout();
    router.replace(`/${lang}/login`);
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label={dict.shell.changePicture}
        onChange={(e) => {
          const picture = e.target.files?.[0];
          e.target.value = "";
          if (picture) change(saveOwnAvatar(user.id, picture));
        }}
      />
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={dict.shell.account}
          className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Avatar name={user.fullName} url={avatarUrl} className="size-9 text-sm" />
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
          <DropdownMenuItem onSelect={() => input.current?.click()}>
            <ImagePlus aria-hidden className="size-4" />
            {avatarUrl ? dict.shell.changePicture : dict.shell.addPicture}
          </DropdownMenuItem>
          {avatarUrl && (
            <DropdownMenuItem onSelect={() => change(removeOwnAvatar(user.id))}>
              <Trash2 aria-hidden className="size-4" />
              {dict.shell.removePicture}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onLogout}>
            <LogOut aria-hidden className="size-4" />
            {dict.common.logout}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
