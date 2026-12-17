"use client";

import type { Dictionary } from "@/app/[lang]/dictionaries";
import { useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";

export function DashboardContent({ dict }: { dict: Pick<Dictionary, "dashboard" | "roles"> }) {
  const state = useSession();
  if (state.status !== "authenticated") return null; // AuthGuard already handled loading / anonymous
  const { user, tenant, role } = state.session;

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{format(dict.dashboard.welcome, { name: user.fullName })}</h1>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <dt className="text-xs text-black/60 dark:text-white/60">{dict.dashboard.company}</dt>
          <dd className="mt-1 font-medium">{tenant.name}</dd>
        </div>
        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          <dt className="text-xs text-black/60 dark:text-white/60">{dict.dashboard.role}</dt>
          <dd className="mt-1 font-medium">{dict.roles[role as keyof Dictionary["roles"]] ?? role}</dd>
        </div>
      </dl>
      <p className="text-sm text-black/65 dark:text-white/65">{dict.dashboard.placeholder}</p>
    </section>
  );
}
