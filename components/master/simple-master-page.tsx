"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { translateFieldErrors } from "@/components/auth/types";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { ArchivedFilter } from "./archived-filter";
import { RowActions } from "./row-actions";
import { canEditMasterData, type Archivable, type MasterDict } from "./types";
import { useZodForm } from "@/hooks/use-zod-form";

export interface FieldDef<T> {
  key: string;
  label: string;
  hint?: string;
  inputMode?: "text" | "decimal";
  /** Initial text for the form from an existing row. */
  read: (row: T) => string;
}

interface Props<T extends Archivable> {
  dict: MasterDict;
  path: string;
  title: string;
  subtitle: string;
  newLabel: string;
  editTitle: string;
  emptyLabel: string;
  schema: z.ZodType;
  fields: FieldDef<T>[];
  /** Columns shown after the name. */
  columns: Column<T>[];
  sortKeys?: Record<string, string>;
}

/** List + create/edit dialog + archive for a simple per-company table (categories, airlines, baggage types). */
export function SimpleMasterPage<T extends Archivable>({
  dict,
  path,
  title,
  subtitle,
  newLabel,
  editTitle,
  emptyLabel,
  schema,
  fields,
  columns,
}: Props<T>) {
  const t = dict.master;
  const session = useSession();
  const canEdit = session.status === "authenticated" && canEditMasterData(session.session.role);
  const query = usePaginatedQuery<T>({
    path,
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<T | "new" | null>(null);

  const cols: Column<T>[] = [
    {
      key: "name",
      header: t.name,
      sortKey: "name",
      cell: (r) => (
        <span className={r.archivedAt ? "text-muted line-through" : "font-medium"}>{r.name}</span>
      ),
    },
    ...columns,
    ...(canEdit
      ? [
          {
            key: "actions",
            header: t.actions,
            className: "w-12 text-end",
            cell: (r: T) => (
              <RowActions
                dict={dict}
                path={path}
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
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
        {canEdit && <Button onClick={() => setEditing("new")}>{newLabel}</Button>}
      </header>
      {!canEdit && session.status === "authenticated" && <Alert tone="info">{t.readOnly}</Alert>}

      <DataTable
        columns={cols}
        query={query}
        rowTitle={(r) => r.name}
        getRowId={(r) => r.id}
        dict={dict.table}
        emptyTitle={emptyLabel}
        toolbar={
          <ArchivedFilter
            dict={t}
            value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
            onChange={(v) => query.setFilter("archived", v)}
          />
        }
      />

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? newLabel : editTitle}
            description={t.archiveHint}
          >
            <EditForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              path={path}
              schema={schema}
              fields={fields}
              row={editing === "new" ? null : editing}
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

function EditForm<T extends Archivable>({
  dict,
  path,
  schema,
  fields,
  row,
  onDone,
}: {
  dict: MasterDict;
  path: string;
  schema: z.ZodType;
  fields: FieldDef<T>[];
  row: T | null;
  onDone: () => void;
}) {
  const t = dict.master;
  const initial = Object.fromEntries(fields.map((f) => [f.key, row ? f.read(row) : ""]));
  const form = useZodForm(schema, initial);
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    if (row) await authedApi(`${path}/${row.id}`, { method: "PATCH", body: data });
    else await authedApi(path, { body: data });
    toast.success(t.saved);
    onDone();
  }, dict.errors);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {form.formError && <Alert>{form.formError}</Alert>}
      {fields.map((f) => (
        <Field
          key={f.key}
          label={f.label}
          hint={f.hint}
          inputMode={f.inputMode}
          value={form.values[f.key]}
          onChange={(e) => form.setValue(f.key, e.target.value)}
          error={errors[f.key]}
        />
      ))}
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {t.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {row ? t.save : t.create}
        </Button>
      </div>
    </form>
  );
}
