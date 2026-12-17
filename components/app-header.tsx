"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Button } from "@/components/ui/button";
import { fetchMe, logout, switchTenant, useSession, type TenantChoice } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";

type Dict = Pick<Dictionary, "common" | "dashboard" | "roles">;

export function AppHeader({ lang, dict }: { lang: Locale; dict: Dict }) {
  const session = useSession();
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantChoice[]>([]);
  const [switching, setSwitching] = useState(false);
  const current = session.status === "authenticated" ? session.session : null;
  const currentTenantId = current?.tenant.id;

  // Companies this person belongs to; reloaded whenever the active company changes.
  useEffect(() => {
    if (!currentTenantId) return;
    let active = true;
    fetchMe()
      .then((me) => active && setTenants(me.tenants))
      .catch(() => undefined); // the switcher just stays a label if this fails
    return () => {
      active = false;
    };
  }, [currentTenantId]);

  async function onSwitch(tenantId: string) {
    if (tenantId === currentTenantId) return;
    setSwitching(true);
    try {
      await switchTenant(tenantId);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  async function onLogout() {
    await logout();
    router.replace(`/${lang}/login`);
  }

  return (
    <header className="border-b border-black/10 dark:border-white/10">
    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3.5 sm:px-8">
      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span aria-hidden className="grid size-7 place-items-center rounded-md bg-accent text-xs font-bold text-white">
            B
          </span>
          {dict.common.appName}
        </span>
        {current &&
          (tenants.length > 1 ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="sr-only">{dict.dashboard.switchCompany}</span>
              <select
                value={current.tenant.id}
                disabled={switching}
                onChange={(e) => onSwitch(e.target.value)}
                className="h-9 rounded-lg border border-black/15 bg-transparent px-2 text-sm dark:border-white/20"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id} className="text-black">
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <span className="text-sm text-black/65 dark:text-white/65">{current.tenant.name}</span>
          ))}
      </div>
      <div className="flex items-center gap-3">
        <LanguageSwitcher current={lang} label={dict.common.language} />
        {current && <span className="hidden text-sm text-black/65 sm:inline dark:text-white/65">{current.user.fullName}</span>}
        <Button variant="ghost" onClick={onLogout}>
          {dict.common.logout}
        </Button>
      </div>
    </div>
    </header>
  );
}
