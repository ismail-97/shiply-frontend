"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { translateFieldErrors } from "@/components/auth/types";
import { CustomerPriceList } from "@/components/pricing/customer-price-list";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { ApiError } from "@/lib/http";
import { format } from "@/lib/i18n/format";
import { emailField } from "@/lib/validation";
import {
  AddressesEditor,
  toAddressPayload,
  toAddressRows,
  type AddressRow,
} from "./addresses-editor";
import { DetailList } from "@/components/ui/detail-list";
import { AddressList, PhoneList } from "./contact-details";
import { ArchivedFilter } from "./archived-filter";
import { PhonesEditor, toPhonePayload, toPhoneRows, type PhoneRow } from "./phones-editor";
import { RowActions } from "./row-actions";
import {
  canEditMasterData,
  type AddressItem,
  type Archivable,
  type MasterDict,
  type PhoneItem,
} from "./types";

type Dict = MasterDict & Pick<Dictionary, "customers" | "pricing">;
type Portal = "none" | "invited" | "active";

interface Customer extends Archivable {
  notes: string | null;
  phones: (PhoneItem & { id: string })[];
  addresses: (AddressItem & { id: string })[];
  portal: Portal;
}

const baseSchema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  notes: z.string().trim().max(2000),
});

export function CustomersPage({ lang, dict }: { lang: string; dict: Dict }) {
  const t = dict.customers;
  const session = useSession();
  const role = session.status === "authenticated" ? session.session.role : "";
  const canEdit = canEditMasterData(role);
  const query = usePaginatedQuery<Customer>({
    path: "/customers",
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<Customer | "new" | null>(null);
  const [inviting, setInviting] = useState<Customer | null>(null);

  const columns: Column<Customer>[] = [
    {
      key: "name",
      header: dict.master.name,
      sortKey: "name",
      cell: (c) => (
        <span className={c.archivedAt ? "text-muted line-through" : "font-medium"}>{c.name}</span>
      ),
    },
    {
      key: "phone",
      header: t.phone,
      cell: (c) => <span dir="ltr">{c.phones[0]?.number ?? "—"}</span>,
    },
    { key: "portal", header: t.portal.label, cell: (c) => t.portal[c.portal] },
    ...(canEdit
      ? [
          {
            key: "actions",
            header: dict.master.actions,
            className: "w-12 text-end",
            cell: (c: Customer) => (
              <RowActions
                dict={dict}
                path="/customers"
                item={c}
                onEdit={() => setEditing(c)}
                onChanged={query.refetch}
                extra={
                  c.portal === "active" || c.archivedAt ? null : (
                    <DropdownMenuItem onSelect={() => setInviting(c)}>
                      {t.portal.invite}
                    </DropdownMenuItem>
                  )
                }
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        {canEdit && <Button onClick={() => setEditing("new")}>{t.new}</Button>}
      </header>
      {!canEdit && session.status === "authenticated" && (
        <Alert tone="info">{dict.master.readOnly}</Alert>
      )}

      <DataTable
        columns={columns}
        query={query}
        rowTitle={(c) => c.name}
        renderDetail={(c) => (
          <DetailList
            items={[
              { label: t.phone, value: <PhoneList phones={c.phones} /> },
              { label: dict.master.addresses, value: <AddressList addresses={c.addresses} /> },
              { label: t.portal.label, value: t.portal[c.portal] },
              { label: dict.master.notes, value: c.notes },
              ...(canEdit
                ? [
                    {
                      label: dict.pricing.customerList,
                      value: <CustomerPriceList key={c.id} dict={dict} customerId={c.id} />,
                    },
                  ]
                : []),
            ]}
          />
        )}
        getRowId={(c) => c.id}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <ArchivedFilter
            dict={dict.master}
            value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
            onChange={(v) => query.setFilter("archived", v)}
          />
        }
      />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? t.new : t.editTitle}
            description={dict.master.archiveHint}
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <CustomerForm
              key={editing === "new" ? "new" : editing.id}
              lang={lang}
              dict={dict}
              customer={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={inviting !== null} onOpenChange={(o) => !o && setInviting(null)}>
        {inviting && (
          <DialogContent
            title={format(t.portal.inviteTitle, { name: inviting.name })}
            description={t.portal.inviteBody}
          >
            <InviteForm
              dict={dict}
              customer={inviting}
              onDone={() => {
                setInviting(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function CustomerForm({
  lang,
  dict,
  customer,
  onDone,
}: {
  lang: string;
  dict: Dict;
  customer: Customer | null;
  onDone: () => void;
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
    if (customer) await authedApi(`/customers/${customer.id}`, { method: "PATCH", body });
    else await authedApi("/customers", { body });
    toast.success(t.saved);
    onDone();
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

const inviteSchema = z.object({ email: emailField });

function InviteForm({
  dict,
  customer,
  onDone,
}: {
  dict: Dict;
  customer: Customer;
  onDone: () => void;
}) {
  const t = dict.customers.portal;
  const form = useZodForm(inviteSchema, { email: "" });
  const errors = translateFieldErrors(form.errors, dict.validation);
  const submit = form.handleSubmit(async (data) => {
    await authedApi(`/customers/${customer.id}/portal-invite`, { body: data });
    toast.success(format(t.sent, { email: data.email }));
    onDone();
  }, dict.errors);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {form.formError && <Alert>{form.formError}</Alert>}
      <Field
        label={t.email}
        type="email"
        dir="ltr"
        autoComplete="off"
        value={form.values.email}
        onChange={(e) => form.setValue("email", e.target.value)}
        error={errors.email}
      />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {t.send}
        </Button>
      </div>
    </form>
  );
}
