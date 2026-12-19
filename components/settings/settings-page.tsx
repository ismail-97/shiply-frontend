"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi, refreshSession, useSession } from "@/lib/auth/session";

export type SettingsDict = Pick<Dictionary, "errors" | "validation" | "settings">;

const CURRENCIES = ["EGP", "TRY", "USD", "EUR", "GBP", "SAR", "AED", "KWD", "QAR"] as const;
const schema = z.object({
  name: z.string().trim().min(2, "nameMin").max(100),
  baseCurrency: z.enum(CURRENCIES),
});

interface Settings {
  id: string;
  name: string;
  baseCurrency: string;
}

export function SettingsPage({ dict }: { dict: SettingsDict }) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const role = session.status === "authenticated" ? session.session.role : "";
  const [loaded, setLoaded] = useState<{ tenantId: string; settings: Settings } | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    const controller = new AbortController();
    authedApi<Settings>("/settings", { signal: controller.signal })
      .then((settings) => setLoaded({ tenantId, settings }))
      .catch(() => undefined);
    return () => controller.abort();
  }, [tenantId]);

  const t = dict.settings;
  const settings = loaded && loaded.tenantId === tenantId ? loaded.settings : null;

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted">{t.subtitle}</p>
      </header>
      {!settings ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : (
        <SettingsForm
          key={settings.id}
          dict={dict}
          settings={settings}
          canEdit={role === "owner" || role === "admin"}
        />
      )}
    </div>
  );
}

function SettingsForm({
  dict,
  settings,
  canEdit,
}: {
  dict: SettingsDict;
  settings: Settings;
  canEdit: boolean;
}) {
  const t = dict.settings;
  const form = useZodForm(schema, { name: settings.name, baseCurrency: settings.baseCurrency });
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    await authedApi("/settings", { method: "PATCH", body: data });
    await refreshSession(); // keeps the company name in the shell current
    toast.success(t.saved);
  }, dict.errors);

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-5 rounded-xl border border-line bg-background p-6"
    >
      {!canEdit && <Alert tone="info">{t.readOnly}</Alert>}
      {form.formError && <Alert>{form.formError}</Alert>}
      <Field
        label={t.companyName}
        value={form.values.name}
        onChange={(e) => form.setValue("name", e.target.value)}
        error={errors.name}
        disabled={!canEdit}
      />
      <div className="flex flex-col gap-1.5">
        <Select
          label={t.baseCurrency}
          value={form.values.baseCurrency}
          onChange={(e) => form.setValue("baseCurrency", e.target.value)}
          disabled={!canEdit}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted">{t.baseCurrencyHint}</p>
      </div>
      {canEdit && (
        <Button type="submit" loading={form.submitting} className="self-start">
          {t.save}
        </Button>
      )}
    </form>
  );
}
