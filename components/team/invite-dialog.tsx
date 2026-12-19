"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import { emailField } from "@/lib/validation";
import { translateFieldErrors } from "@/components/auth/types";
import { grantableRoles, INVITABLE_ROLES, type TeamDict } from "./types";

const schema = z.object({ email: emailField, role: z.enum(INVITABLE_ROLES, "role") });

export function InviteDialog({
  dict,
  actorRole,
  onDone,
}: {
  dict: TeamDict;
  actorRole: string;
  onDone: () => void;
}) {
  const t = dict.team;
  const [open, setOpen] = useState(false);
  const roles = grantableRoles(actorRole);
  const form = useZodForm(schema, {
    email: "",
    role: roles.includes("dispatcher") ? "dispatcher" : roles[0],
  });
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    await authedApi("/team/invitations", { body: data });
    toast.success(format(t.toasts.invited, { email: data.email }));
    setOpen(false);
    form.reset();
    onDone();
  }, dict.errors);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button onClick={() => setOpen(true)}>{t.invite}</Button>
      <DialogContent title={t.inviteDialog.title} description={t.inviteDialog.description}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {form.formError && <Alert>{form.formError}</Alert>}
          <Field
            label={t.inviteDialog.email}
            type="email"
            dir="ltr"
            autoComplete="off"
            value={form.values.email}
            onChange={(e) => form.setValue("email", e.target.value)}
            error={errors.email}
          />
          <Select
            label={t.inviteDialog.role}
            value={form.values.role}
            onChange={(e) => form.setValue("role", e.target.value)}
            error={errors.role}
          >
            {roles.map((r) => (
              <option key={r} value={r}>
                {dict.roles[r]}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" loading={form.submitting}>
              {t.inviteDialog.send}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
