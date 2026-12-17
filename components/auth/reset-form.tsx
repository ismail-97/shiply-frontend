"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/components/ui/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ApiError, request } from "@/lib/http";
import { errorMessage } from "@/lib/errors";
import { resetSchema, validate } from "@/lib/validation";
import { translateFieldErrors, type FieldErrors, type FormDict } from "./types";

type Dict = FormDict & Pick<Dictionary, "reset">;
type Phase = "form" | "done" | "invalid";

export function ResetForm({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.reset;
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [phase, setPhase] = useState<Phase>(token ? "form" : "invalid");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = validate(resetSchema, { password });
    if (!parsed.ok) return setFieldErrors(translateFieldErrors(parsed.errors, dict.validation));
    setFieldErrors({});

    setPending(true);
    try {
      await request("/auth/reset-password", { body: { token, password: parsed.data.password } });
      setPhase("done");
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_TOKEN") setPhase("invalid");
      else setFormError(errorMessage(err, dict.errors));
    } finally {
      setPending(false);
    }
  }

  const link = "text-center text-sm font-medium text-accent-text hover:underline";

  if (phase === "done") {
    return (
      <AuthCard title={t.successTitle} subtitle={t.successBody}>
        <Link href={`/${lang}/login`} className={link}>
          {t.goToLogin}
        </Link>
      </AuthCard>
    );
  }
  if (phase === "invalid") {
    return (
      <AuthCard title={t.invalidTitle} subtitle={t.invalidBody}>
        <Link href={`/${lang}/forgot-password`} className={link}>
          {t.requestNew}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.title} subtitle={t.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        <Field
          label={t.newPassword}
          autoComplete="new-password"
          toggle={{ show: dict.common.show, hide: dict.common.hide }}
          dir="ltr"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
        />
        <Button type="submit" loading={pending}>
          {t.submit}
        </Button>
      </form>
    </AuthCard>
  );
}
