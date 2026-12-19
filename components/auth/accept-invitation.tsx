"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Alert } from "@/components/ui/alert";
import { AuthCard } from "@/components/ui/auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { acceptInvitation, logout, registerWithInvitation, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { request } from "@/lib/http";
import { format } from "@/lib/i18n/format";
import { newPasswordField } from "@/lib/validation";
import { translateFieldErrors, type FormDict } from "./types";

type Dict = FormDict & Pick<Dictionary, "accept" | "roles">;

interface Preview {
  email: string;
  role: string;
  companyName: string;
  inviterName: string;
  accountExists: boolean;
}
type PreviewState =
  { status: "loading" } | { status: "invalid" } | { status: "ready"; preview: Preview };

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "nameMin"),
  password: newPasswordField,
});

export function AcceptInvitation({ lang, dict }: { lang: string; dict: Dict }) {
  const token = useSearchParams().get("token") ?? "";
  const [fetched, setState] = useState<PreviewState>({ status: "loading" });
  const state: PreviewState = token ? fetched : { status: "invalid" };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    request<Preview>(`/invitations/preview?token=${encodeURIComponent(token)}`, {
      signal: controller.signal,
    })
      .then((preview) => setState({ status: "ready", preview }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "invalid" });
      });
    return () => controller.abort();
  }, [token]);

  const t = dict.accept;
  if (state.status === "loading") return <p className="text-sm">{t.loading}</p>;
  if (state.status === "invalid") {
    return (
      <AuthCard title={t.invalidTitle} subtitle={t.invalidBody}>
        <Link
          href={`/${lang}/login`}
          className="text-center text-sm text-accent-text hover:underline"
        >
          {dict.common.backToLogin}
        </Link>
      </AuthCard>
    );
  }

  const { preview } = state;
  const title = format(t.title, { company: preview.companyName });
  const intro = format(t.intro, {
    inviter: preview.inviterName,
    email: preview.email,
    company: preview.companyName,
    role: dict.roles[preview.role as keyof typeof dict.roles] ?? preview.role,
  });

  return (
    <AuthCard title={title} subtitle={intro}>
      {preview.accountExists ? (
        <ExistingAccount lang={lang} dict={dict} token={token} preview={preview} />
      ) : (
        <NewAccount lang={lang} dict={dict} token={token} />
      )}
    </AuthCard>
  );
}

function NewAccount({ lang, dict, token }: { lang: string; dict: Dict; token: string }) {
  const router = useRouter();
  const form = useZodForm(registerSchema, { fullName: "", password: "" });
  const errors = translateFieldErrors(form.errors, dict.validation);

  const onSubmit = form.handleSubmit(async (data) => {
    await registerWithInvitation({ token, ...data, locale: lang });
    router.replace(`/${lang}/dashboard`);
  }, dict.errors);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-sm font-medium">{dict.accept.createTitle}</p>
      {form.formError && <Alert>{form.formError}</Alert>}
      <Field
        label={dict.common.fullName}
        autoComplete="name"
        value={form.values.fullName}
        onChange={(e) => form.setValue("fullName", e.target.value)}
        error={errors.fullName}
      />
      <Field
        label={dict.common.password}
        autoComplete="new-password"
        toggle={{ show: dict.common.show, hide: dict.common.hide }}
        dir="ltr"
        value={form.values.password}
        onChange={(e) => form.setValue("password", e.target.value)}
        error={errors.password}
      />
      <Button type="submit" loading={form.submitting}>
        {dict.accept.submit}
      </Button>
    </form>
  );
}

function ExistingAccount({
  lang,
  dict,
  token,
  preview,
}: {
  lang: string;
  dict: Dict;
  token: string;
  preview: Preview;
}) {
  const t = dict.accept;
  const router = useRouter();
  const session = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session.status === "loading") return <p className="text-sm">{dict.common.loading}</p>;

  if (session.status === "anonymous") {
    const next = encodeURIComponent(
      `/${lang}/accept-invitation?token=${encodeURIComponent(token)}`,
    );
    return (
      <>
        <Alert tone="info">{t.haveAccount}</Alert>
        <Link
          href={`/${lang}/login?next=${next}`}
          className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
        >
          {t.signInToJoin}
        </Link>
      </>
    );
  }

  const current = session.session.user.email;
  if (current.toLowerCase() !== preview.email.toLowerCase()) {
    return (
      <>
        <Alert>{format(t.wrongAccount, { current, email: preview.email })}</Alert>
        <Button variant="outline" onClick={() => void logout()}>
          {dict.common.logout}
        </Button>
      </>
    );
  }

  async function join() {
    setPending(true);
    setError(null);
    try {
      await acceptInvitation(token);
      router.replace(`/${lang}/dashboard`);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setPending(false);
    }
  }

  return (
    <>
      {error && <Alert>{error}</Alert>}
      <Button onClick={join} loading={pending}>
        {format(t.join, { company: preview.companyName })}
      </Button>
    </>
  );
}
