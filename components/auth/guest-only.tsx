"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/lib/auth/session";

/** Sign-in / sign-up pages: someone who already has a session is sent to the dashboard instead. */
export function GuestOnly({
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

  useEffect(() => {
    if (session.status === "authenticated") router.replace(`/${lang}/dashboard`);
  }, [session.status, router, lang]);

  if (session.status === "authenticated") return <p className="text-sm">{loadingLabel}</p>;
  return <>{children}</>; // also while "loading": the form is usable immediately
}
