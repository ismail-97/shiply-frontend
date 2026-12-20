"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/lib/auth/session";
import { canVisit, navFor } from "@/lib/nav";

/** Sends people away from screens their role has no menu item for. The backend enforces access. */
export function RoleGuard({ lang, children }: { lang: string; children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const role = session.status === "authenticated" ? session.session.role : null;
  const allowed = role !== null && canVisit(role, pathname);

  useEffect(() => {
    if (role && !allowed) router.replace(`/${lang}${navFor(role)[0].path}`);
  }, [role, allowed, router, lang]);

  return allowed ? <>{children}</> : null;
}
