"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/components/ui/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { login, selectTenant, type TenantChoice } from "@/lib/auth/session";
import { ApiError, request } from "@/lib/http";
import { errorMessage } from "@/lib/errors";
import { safeNextPath } from "@/lib/safe-next";
import { loginSchema, validate } from "@/lib/validation";
import { translateFieldErrors, type FieldErrors, type FormDict } from "./types";

type Dict = FormDict & Pick<Dictionary, "login" | "roles">;
type Step = { kind: "credentials" } | { kind: "tenant"; token: string; tenants: TenantChoice[] };

export function LoginForm({ lang, dict }: { lang: string; dict: Dict }) {
  const router = useRouter();
  const t = dict.login;
  const [step, setStep] = useState<Step>({ kind: "credentials" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState(false);
  const [pending, setPending] = useState(false);

  /** Back to where the user was heading (validated: same-site paths only) or the dashboard. */
  function enter() {
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(safeNextPath(next, `/${lang}/dashboard`));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setUnverified(false);
    setResent(false);

    const parsed = validate(loginSchema, { email, password });
    if (!parsed.ok) return setFieldErrors(translateFieldErrors(parsed.errors, dict.validation));
    setFieldErrors({});

    setPending(true);
    try {
      const result = await login(parsed.data.email, parsed.data.password);
      if (result.status === "authenticated") return enter();
      setStep({ kind: "tenant", token: result.selectionToken, tenants: result.tenants });
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
      setUnverified(err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED");
    } finally {
      setPending(false);
    }
  }

  async function choose(tenantId: string) {
    if (step.kind !== "tenant") return;
    setFormError(null);
    setPending(true);
    try {
      await selectTenant(step.token, tenantId);
      enter();
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
      // An expired selection token can't be retried: start over.
      if (err instanceof ApiError && err.code === "INVALID_SELECTION_TOKEN")
        setStep({ kind: "credentials" });
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    try {
      await request("/auth/resend-verification", { body: { email: email.trim().toLowerCase() } });
      setResent(true);
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
    }
  }

  if (step.kind === "tenant") {
    return (
      <AuthCard title={t.selectTitle} subtitle={t.selectSubtitle}>
        {formError && <Alert>{formError}</Alert>}
        <ul className="flex flex-col gap-2">
          {step.tenants.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={pending}
                onClick={() => choose(c.id)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-black/10 px-4 py-3 text-start transition-colors hover:border-accent hover:bg-accent/5 disabled:opacity-60 dark:border-white/15"
              >
                <span className="font-medium">{c.name}</span>
                <span className="text-xs text-black/60 dark:text-white/60">
                  {dict.roles[c.role as keyof Dictionary["roles"]] ?? c.role}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <Button variant="ghost" type="button" onClick={() => setStep({ kind: "credentials" })}>
          {dict.common.backToLogin}
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.title} subtitle={t.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        {unverified && (
          <div className="flex flex-col gap-2 text-sm">
            {resent ? (
              <Alert tone="success">{t.resent}</Alert>
            ) : (
              <p>
                {t.unverifiedHint}{" "}
                <button
                  type="button"
                  onClick={resend}
                  className="font-medium text-accent-text hover:underline"
                >
                  {t.resend}
                </button>
              </p>
            )}
          </div>
        )}
        <Field
          label={dict.common.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <Field
          label={dict.common.password}
          autoComplete="current-password"
          toggle={{ show: dict.common.show, hide: dict.common.hide }}
          dir="ltr"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />
        <div className="-mt-2 text-end text-sm">
          <Link href={`/${lang}/forgot-password`} className="text-accent-text hover:underline">
            {t.forgot}
          </Link>
        </div>
        <Button type="submit" loading={pending}>
          {t.submit}
        </Button>
      </form>
      <p className="text-center text-sm text-black/65 dark:text-white/65">
        {t.noAccount}{" "}
        <Link href={`/${lang}/signup`} className="font-medium text-accent-text hover:underline">
          {t.signupLink}
        </Link>
      </p>
    </AuthCard>
  );
}
