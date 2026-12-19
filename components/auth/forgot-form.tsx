"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/components/ui/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { request } from "@/lib/http";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { forgotSchema, validate } from "@/lib/validation";
import { translateFieldErrors, type FieldErrors, type FormDict } from "./types";

type Dict = FormDict & Pick<Dictionary, "forgot">;

export function ForgotForm({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.forgot;
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = validate(forgotSchema, { email });
    if (!parsed.ok) return setFieldErrors(translateFieldErrors(parsed.errors, dict.validation));
    setFieldErrors({});

    setPending(true);
    try {
      await request("/auth/forgot-password", { body: { email: parsed.data.email } });
      setSentTo(parsed.data.email); // same message whether or not the account exists
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
    } finally {
      setPending(false);
    }
  }

  const back = (
    <Link href={`/${lang}/login`} className="text-center text-sm text-accent-text hover:underline">
      {dict.common.backToLogin}
    </Link>
  );

  if (sentTo) {
    return (
      <AuthCard title={t.sentTitle} subtitle={format(t.sentBody, { email: sentTo })}>
        {back}
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.title} subtitle={t.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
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
        <Button type="submit" loading={pending}>
          {t.submit}
        </Button>
      </form>
      {back}
    </AuthCard>
  );
}
