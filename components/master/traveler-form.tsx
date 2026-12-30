"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { PhonesEditor, toPhonePayload, toPhoneRows, type PhoneRow } from "./phones-editor";
import type { Archivable, MasterDict, PhoneItem } from "./types";

export interface Traveler extends Archivable {
  idNote: string | null;
  notes: string | null;
  phones: (PhoneItem & { id: string })[];
}

const schema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  idNote: z.string().trim().max(200),
  notes: z.string().trim().max(2000),
});

export function TravelerForm({
  dict,
  traveler,
  onDone,
}: {
  dict: MasterDict & Pick<Dictionary, "travelers">;
  traveler: Traveler | null;
  onDone: (saved: Traveler) => void;
}) {
  const t = dict.master;
  const form = useZodForm(schema, {
    name: traveler?.name ?? "",
    idNote: traveler?.idNote ?? "",
    notes: traveler?.notes ?? "",
  });
  const [phones, setPhones] = useState<PhoneRow[]>(toPhoneRows(traveler?.phones ?? []));
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    const body = {
      name: data.name,
      idNote: data.idNote || null,
      notes: data.notes || null,
      phones: toPhonePayload(phones),
    };
    const saved = traveler
      ? await authedApi<Traveler>(`/travelers/${traveler.id}`, { method: "PATCH", body })
      : await authedApi<Traveler>("/travelers", { body });
    toast.success(t.saved);
    onDone(saved);
  }, dict.errors);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {form.formError && <Alert>{form.formError}</Alert>}
      <Field
        label={t.name}
        value={form.values.name}
        onChange={(e) => form.setValue("name", e.target.value)}
        error={errors.name}
      />
      <Field
        label={dict.travelers.idNote}
        value={form.values.idNote}
        onChange={(e) => form.setValue("idNote", e.target.value)}
        error={errors.idNote}
      />
      <Field
        label={t.notes}
        value={form.values.notes}
        onChange={(e) => form.setValue("notes", e.target.value)}
        error={errors.notes}
      />
      <PhonesEditor dict={t} rows={phones} onChange={setPhones} />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {t.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {traveler ? t.save : t.create}
        </Button>
      </div>
    </form>
  );
}
