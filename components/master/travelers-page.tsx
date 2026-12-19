"use client";

import { Attachments } from "@/components/files/attachments";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { translateFieldErrors } from "@/components/auth/types";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi, useSession } from "@/lib/auth/session";
import { DetailList } from "@/components/ui/detail-list";
import { PhoneList } from "./contact-details";
import { ArchivedFilter } from "./archived-filter";
import { PhonesEditor, toPhonePayload, toPhoneRows, type PhoneRow } from "./phones-editor";
import { RowActions } from "./row-actions";
import { canEditMasterData, type Archivable, type MasterDict, type PhoneItem } from "./types";

type Dict = MasterDict & Pick<Dictionary, "travelers" | "files">;

interface Traveler extends Archivable {
  idNote: string | null;
  notes: string | null;
  phones: (PhoneItem & { id: string })[];
}

const schema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  idNote: z.string().trim().max(200),
  notes: z.string().trim().max(2000),
});

export function TravelersPage({ dict, lang }: { dict: Dict; lang: string }) {
  const t = dict.travelers;
  const session = useSession();
  const canEdit = session.status === "authenticated" && canEditMasterData(session.session.role);
  const query = usePaginatedQuery<Traveler>({
    path: "/travelers",
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<Traveler | "new" | null>(null);

  const columns: Column<Traveler>[] = [
    {
      key: "name",
      header: dict.master.name,
      sortKey: "name",
      cell: (r) => (
        <span className={r.archivedAt ? "text-muted line-through" : "font-medium"}>{r.name}</span>
      ),
    },
    {
      key: "phone",
      header: t.phone,
      cell: (r) => <span dir="ltr">{r.phones[0]?.number ?? "—"}</span>,
    },
    { key: "idNote", header: t.idNote, cell: (r) => r.idNote ?? "—" },
    ...(canEdit
      ? [
          {
            key: "actions",
            header: dict.master.actions,
            className: "w-12 text-end",
            cell: (r: Traveler) => (
              <RowActions
                dict={dict}
                path="/travelers"
                item={r}
                onEdit={() => setEditing(r)}
                onChanged={query.refetch}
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
        rowTitle={(r) => r.name}
        renderDetail={(r) => (
          <div className="flex flex-col gap-4">
            <DetailList
              items={[
                { label: t.phone, value: <PhoneList phones={r.phones} /> },
                { label: t.idNote, value: r.idNote },
                { label: dict.master.notes, value: r.notes },
              ]}
            />
            {canEdit && (
              <Attachments
                key={r.id}
                dict={dict}
                lang={lang}
                targetType="traveler"
                targetId={r.id}
              />
            )}
          </div>
        )}
        getRowId={(r) => r.id}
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
            className="max-h-[90vh] overflow-y-auto"
          >
            <TravelerForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              traveler={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function TravelerForm({
  dict,
  traveler,
  onDone,
}: {
  dict: Dict;
  traveler: Traveler | null;
  onDone: () => void;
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
    if (traveler) await authedApi(`/travelers/${traveler.id}`, { method: "PATCH", body });
    else await authedApi("/travelers", { body });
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
