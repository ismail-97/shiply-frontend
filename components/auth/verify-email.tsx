"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { AuthCard } from "@/components/ui/auth-card";
import { request } from "@/lib/http";

type Dict = Pick<Dictionary, "verify">;

// The link is single-use. React StrictMode runs effects twice in development, so the request is shared
// per token: the second run reuses the first result instead of failing with "already used".
const attempts = new Map<string, Promise<boolean>>();
function verifyOnce(token: string): Promise<boolean> {
  let attempt = attempts.get(token);
  if (!attempt) {
    attempt = request("/auth/verify-email", { body: { token } }).then(
      () => true,
      () => false,
    );
    attempts.set(token, attempt);
  }
  return attempt;
}

export function VerifyEmail({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.verify;
  const token = useSearchParams().get("token") ?? "";
  const [phase, setPhase] = useState<"verifying" | "ok" | "failed">(token ? "verifying" : "failed");

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyOnce(token).then((ok) => active && setPhase(ok ? "ok" : "failed"));
    return () => {
      active = false;
    };
  }, [token]);

  const link = "text-center text-sm font-medium text-accent-text hover:underline";

  if (phase === "verifying") {
    return (
      <div role="status" className="flex items-center gap-3 text-sm">
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-accent border-t-transparent"
        />
        {t.verifying}
      </div>
    );
  }
  if (phase === "ok") {
    return (
      <AuthCard title={t.successTitle} subtitle={t.successBody}>
        <Link href={`/${lang}/login`} className={link}>
          {t.goToLogin}
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title={t.failedTitle} subtitle={t.failedBody}>
      <Link href={`/${lang}/login`} className={link}>
        {t.goToLogin}
      </Link>
    </AuthCard>
  );
}
