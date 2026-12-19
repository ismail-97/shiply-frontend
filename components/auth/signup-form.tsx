"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/components/ui/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { request } from "@/lib/http";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { signupSchema, validate } from "@/lib/validation";
import { translateFieldErrors, type FieldErrors, type FormDict } from "./types";

type Dict = FormDict & Pick<Dictionary, "signup">;
const RESEND_COOLDOWN_S = 60;

export function SignupForm({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.signup;
  const [values, setValues] = useState({ fullName: "", companyName: "", email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = validate(signupSchema, values);
    if (!parsed.ok) return setFieldErrors(translateFieldErrors(parsed.errors, dict.validation));
    setFieldErrors({});

    setPending(true);
    try {
      await request("/auth/signup", { body: { ...parsed.data, locale: lang } });
      setSentTo(parsed.data.email);
      setCooldown(RESEND_COOLDOWN_S);
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
    } finally {
      setPending(false);
    }
  }

  async function resend() {
    if (!sentTo || cooldown > 0) return;
    setResent(false);
    try {
      await request("/auth/resend-verification", { body: { email: sentTo } });
      setResent(true);
      setCooldown(RESEND_COOLDOWN_S);
    } catch (err) {
      setFormError(errorMessage(err, dict.errors));
    }
  }

  if (sentTo) {
    return (
      <AuthCard title={t.checkTitle} subtitle={format(t.checkBody, { email: sentTo })}>
        {formError && <Alert>{formError}</Alert>}
        {resent && <Alert tone="success">{t.resent}</Alert>}
        <Button variant="ghost" type="button" onClick={resend} disabled={cooldown > 0}>
          {cooldown > 0 ? format(t.resendIn, { seconds: cooldown }) : t.resend}
        </Button>
        <Link
          href={`/${lang}/login`}
          className="text-center text-sm text-accent-text hover:underline"
        >
          {dict.common.backToLogin}
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.title} subtitle={t.subtitle}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        <Field
          label={dict.common.fullName}
          autoComplete="name"
          value={values.fullName}
          onChange={set("fullName")}
          error={fieldErrors.fullName}
        />
        <Field
          label={dict.common.companyName}
          autoComplete="organization"
          value={values.companyName}
          onChange={set("companyName")}
          error={fieldErrors.companyName}
        />
        <Field
          label={dict.common.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          value={values.email}
          onChange={set("email")}
          error={fieldErrors.email}
        />
        <Field
          label={dict.common.password}
          autoComplete="new-password"
          toggle={{ show: dict.common.show, hide: dict.common.hide }}
          dir="ltr"
          value={values.password}
          onChange={set("password")}
          error={fieldErrors.password}
          hint={t.passwordHint}
        />
        <Button type="submit" loading={pending}>
          {t.submit}
        </Button>
      </form>
      <p className="text-center text-sm text-black/65 dark:text-white/65">
        {t.haveAccount}{" "}
        <Link href={`/${lang}/login`} className="font-medium text-accent-text hover:underline">
          {t.loginLink}
        </Link>
      </p>
    </AuthCard>
  );
}
