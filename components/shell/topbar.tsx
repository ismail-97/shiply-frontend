"use client";

import { Menu } from "lucide-react";
import { useState } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { SidebarContent } from "./sidebar-nav";
import { TenantSwitcher } from "./tenant-switcher";
import type { ShellDict } from "./types";
import { UserMenu } from "./user-menu";

export function Topbar({ lang, dict }: { lang: Locale; dict: ShellDict }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-background px-4 py-2.5 sm:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label={dict.shell.openMenu}
          >
            <Menu aria-hidden className="size-5" />
          </Button>
        </SheetTrigger>
        <SheetContent title={dict.shell.mainNavigation}>
          <SidebarContent lang={lang} dict={dict} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      <TenantSwitcher dict={dict} />
      <div className="ms-auto flex items-center gap-3">
        <LanguageSwitcher current={lang} label={dict.common.language} />
        <UserMenu lang={lang} dict={dict} />
      </div>
    </header>
  );
}
