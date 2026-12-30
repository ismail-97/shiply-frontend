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
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import { emailField } from "@/lib/validation";
import { DetailList } from "@/components/ui/detail-list";
import { AddressList, PhoneList } from "./contact-details";
import { ArchivedFilter } from "./archived-filter";
import { RowActions } from "./row-actions";
import { CustomerForm, type Customer } from "./customer-form";
import { canEditMasterData, type MasterDict } from "./types";

type Dict = MasterDict & Pick<Dictionary, "customers" | "pricing">;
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
        renderActions={(c, close) =>
          canEdit && (
            <RowActions
              dict={dict}
              path="/customers"
              item={c}
              onEdit={() => setEditing(c)}
              onArchived={() => {
                close();
                query.refetch();
              }}
              extra={
                c.portal !== "active" &&
                !c.archivedAt && (
                  <Button size="sm" variant="outline" onClick={() => setInviting(c)}>
                    {t.portal.invite}
                  </Button>
                )
              }
            />
          )
        }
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
