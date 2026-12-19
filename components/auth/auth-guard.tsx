"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/lib/auth/session";

/**
 * Gate for signed-in pages. The decision comes from a real session refresh, not from the mere presence of a
 * cookie. The backend still authorizes every API call, so this guard is about UX, not security.
 */
export function AuthGuard({
  lang,
  loadingLabel,
  children,
}: {
  lang: string;
  loadingLabel: string;
  children: ReactNode;
}) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (session.status === "anonymous")
      router.replace(`/${lang}/login?next=${encodeURIComponent(pathname)}`);
  }, [session.status, router, lang, pathname]);

  if (session.status !== "authenticated") {
    return (
      <div
        className="flex min-h-dvh items-center justify-center text-sm text-black/60 dark:text-white/60"
        role="status"
      >
        {loadingLabel}
      </div>
    );
  }
  return <>{children}</>;
}
