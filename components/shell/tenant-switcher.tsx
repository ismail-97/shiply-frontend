"use client";

import { Building2, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { fetchMe, switchTenant, useSession, type TenantChoice } from "@/lib/auth/session";
import type { ShellDict } from "./types";

export function TenantSwitcher({ dict }: { dict: ShellDict }) {
  const state = useSession();
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantChoice[]>([]);
  const [switching, setSwitching] = useState(false);
  const current = state.status === "authenticated" ? state.session.tenant : null;

  // Companies this person belongs to; reloaded whenever the active company changes.
  useEffect(() => {
    if (!current?.id) return;
    let active = true;
    fetchMe()
      .then((me) => active && setTenants(me.tenants))
      .catch(() => undefined); // the switcher just stays a label if this fails
    return () => {
      active = false;
    };
  }, [current?.id]);

  if (!current) return null;

  async function onSwitch(tenantId: string) {
    if (tenantId === current?.id) return;
    setSwitching(true);
    try {
      await switchTenant(tenantId);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  const label = (
    <>
      <Building2 aria-hidden className="size-4 text-muted" />
      <span className="max-w-40 truncate">{current.name}</span>
    </>
  );

  if (tenants.length < 2)
    return <span className="inline-flex items-center gap-2 text-sm font-medium">{label}</span>;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={switching}
          aria-label={dict.shell.switchCompany}
        >
          {label}
          <ChevronDown aria-hidden className="size-3.5 text-muted" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>{dict.shell.companies}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={current.id} onValueChange={onSwitch}>
          {tenants.map((t) => (
            <DropdownMenuRadioItem key={t.id} value={t.id}>
              {t.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
