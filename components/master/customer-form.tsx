"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { ApiError } from "@/lib/http";
import {
  AddressesEditor,
  toAddressPayload,
  toAddressRows,
  type AddressRow,
} from "./addresses-editor";
import { PhonesEditor, toPhonePayload, toPhoneRows, type PhoneRow } from "./phones-editor";
import type { AddressItem, Archivable, MasterDict, PhoneItem } from "./types";

export type Portal = "none" | "invited" | "active";

export interface Customer extends Archivable {
  notes: string | null;
  phones: (PhoneItem & { id: string })[];
  addresses: (AddressItem & { id: string })[];
  portal: Portal;
}

const baseSchema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  notes: z.string().trim().max(2000),
});

export function CustomerForm({
  lang,
  dict,
  customer,
  onDone,
}: {
  lang: string;
  dict: MasterDict;
  customer: Customer | null;
  onDone: (saved: Customer) => void;
}) {
  const t = dict.master;
  const form = useZodForm(baseSchema, { name: customer?.name ?? "", notes: customer?.notes ?? "" });
  const [phones, setPhones] = useState<PhoneRow[]>(toPhoneRows(customer?.phones ?? []));
  const [addresses, setAddresses] = useState<AddressRow[]>(
    toAddressRows(customer?.addresses ?? []),
  );
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    const addressPayload = toAddressPayload(addresses);
    if (addressPayload.some((a) => !a.countryCode)) throw new ApiError(400, "UNKNOWN_COUNTRY");
    const body = {
      name: data.name,
      notes: data.notes || null,
      phones: toPhonePayload(phones),
      addresses: addressPayload,
    };
    const saved = customer
      ? await authedApi<Customer>(`/customers/${customer.id}`, { method: "PATCH", body })
      : await authedApi<Customer>("/customers", { body });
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
        label={t.notes}
        value={form.values.notes}
        onChange={(e) => form.setValue("notes", e.target.value)}
        error={errors.notes}
      />
      <PhonesEditor dict={t} rows={phones} onChange={setPhones} />
      <AddressesEditor dict={t} lang={lang} rows={addresses} onChange={setAddresses} />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {t.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {customer ? t.save : t.create}
        </Button>
      </div>
    </form>
  );
}
