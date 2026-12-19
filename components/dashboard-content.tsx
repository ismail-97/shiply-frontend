"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";

export function DashboardContent({
  dict,
  lang,
}: {
  dict: Pick<Dictionary, "dashboard" | "roles">;
  lang: string;
}) {
  const state = useSession();
  const router = useRouter();
  const customer = state.status === "authenticated" && state.session.role === "customer";

  // The portal starts at the customer's shipments; the dashboard is for staff.
  useEffect(() => {
    if (customer) router.replace(`/${lang}/shipments`);
  }, [customer, lang, router]);

  if (state.status !== "authenticated" || customer) return null; // AuthGuard already handled loading / anonymous
  const { user, tenant, role } = state.session;

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-4">
      <h1 className="text-2xl font-semibold tracking-tight">
        {format(dict.dashboard.welcome, { name: user.fullName })}
      </h1>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-background p-4">
          <dt className="text-xs text-muted">{dict.dashboard.company}</dt>
          <dd className="mt-1 font-medium">{tenant.name}</dd>
        </div>
        <div className="rounded-xl border border-line bg-background p-4">
          <dt className="text-xs text-muted">{dict.dashboard.role}</dt>
          <dd className="mt-1 font-medium">
            {dict.roles[role as keyof Dictionary["roles"]] ?? role}
          </dd>
        </div>
      </dl>
      <p className="text-sm text-muted">{dict.dashboard.placeholder}</p>
    </section>
  );
}
