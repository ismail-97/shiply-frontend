"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { CURRENCIES } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { PriceListDetail } from "./price-list-detail";
import type { PriceList, PricingDict } from "./types";

export function PricingPage({ lang, dict }: { lang: string; dict: PricingDict }) {
  const t = dict.pricing;
  const query = usePaginatedQuery<PriceList>({
    path: "/price-lists",
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<PriceList | "new" | null>(null);

  const columns: Column<PriceList>[] = [
    {
      key: "name",
      header: dict.master.name,
      sortKey: "name",
      cell: (l) => (
        <span className={l.archivedAt ? "text-muted line-through" : "font-medium"}>{l.name}</span>
      ),
    },
    { key: "currency", header: t.currency, cell: (l) => l.currency },
    { key: "default", header: t.isDefault, cell: (l) => (l.isDefault ? "✓" : "") },
    {
      key: "prices",
      header: t.current,
      cell: (l) => (l.current ? format(t.itemCount, { count: l.current.items.length }) : t.none),
    },
    {
      key: "actions",
      header: dict.master.actions,
      className: "w-12 text-end",
      cell: (l) => (
        <RowActions
          dict={dict}
          path="/price-lists"
          item={l}
          onEdit={() => setEditing(l)}
          onChanged={query.refetch}
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <Button onClick={() => setEditing("new")}>{t.new}</Button>
      </header>

      <DataTable
        columns={columns}
        query={query}
        rowTitle={(l) => `${l.name} · ${l.currency}`}
        renderDetail={(l) => (
          <PriceListDetail key={l.id} dict={dict} lang={lang} list={l} onChanged={query.refetch} />
        )}
        getRowId={(l) => l.id}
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
          <DialogContent title={editing === "new" ? t.new : t.editTitle}>
            <ListForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              list={editing === "new" ? null : editing}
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

function ListForm({
  dict,
  list,
  onDone,
}: {
  dict: PricingDict;
  list: PriceList | null;
  onDone: () => void;
}) {
  const t = dict.pricing;
  const [name, setName] = useState(list?.name ?? "");
  const [currency, setCurrency] = useState(list?.currency ?? "EGP");
  const [isDefault, setDefault] = useState(list?.isDefault ?? false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError(dict.validation.required);
    setSubmitting(true);
    try {
      const body = { name: name.trim(), isDefault };
      if (list) await authedApi(`/price-lists/${list.id}`, { method: "PATCH", body });
      else await authedApi("/price-lists", { body: { ...body, currency } });
      toast.success(dict.master.saved);
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <Field label={dict.master.name} value={name} onChange={(e) => setName(e.target.value)} />
      {!list && (
        <Select label={t.currency} value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isDefault} onChange={(e) => setDefault(e.target.checked)} />
        {t.makeDefault}
      </label>
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {list ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
