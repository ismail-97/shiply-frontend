"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { canEditMasterData, type MasterDict } from "@/components/master/types";
import { formatKg, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useApiResource } from "@/hooks/use-api-resource";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { AmountField } from "./amount-field";
import type { Amount, Product } from "./types";

type Dict = MasterDict & Pick<Dictionary, "goods" | "money">;

/** The products a company buys and resells. */
export function GoodsPage({ dict, lang }: { dict: Dict; lang: string }) {
  const t = dict.goods;
  const session = useSession();
  const canEdit = session.status === "authenticated" && canEditMasterData(session.session.role);
  const query = usePaginatedQuery<Product>({
    path: "/products",
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const money = (a: Amount | null | undefined) =>
    a ? formatMoney(a.amount, a.currency, lang) : "—";

  const columns: Column<Product>[] = [
    {
      key: "name",
      header: t.product,
      sortKey: "name",
      cell: (r) => (
        <span className={r.archivedAt ? "text-muted line-through" : "font-medium"}>{r.name}</span>
      ),
    },
    // Same roles: whoever may edit the list may see what things cost.
    ...(canEdit ? [{ key: "cost", header: t.cost, cell: (r: Product) => money(r.cost) }] : []),
    { key: "price", header: t.price, cell: (r) => money(r.price) },
    {
      key: "weight",
      header: t.pieceWeight,
      cell: (r) => (r.weightKg === null ? "—" : formatKg(r.weightKg, lang)),
    },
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
        renderActions={(r, close) =>
          canEdit && (
            <RowActions
              dict={dict}
              path="/products"
              item={r}
              onEdit={() => setEditing(r)}
              onArchived={() => {
                close();
                query.refetch();
              }}
            />
          )
        }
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
            description={t.usualHint}
            className="max-h-[90vh] overflow-y-auto"
          >
            <ProductForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              product={editing === "new" ? null : editing}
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

const typed = (a: Amount | null | undefined) =>
  a ? String(a.amount / minorFactor(a.currency)) : "";

function ProductForm({
  dict,
  product,
  onDone,
}: {
  dict: Dict;
  product: Product | null;
  onDone: () => void;
}) {
  const t = dict.goods;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const base = settings?.baseCurrency ?? "EGP";
  const [name, setName] = useState(product?.name ?? "");
  const [cost, setCost] = useState(typed(product?.cost));
  const [costCurrency, setCostCurrency] = useState(product?.cost?.currency ?? null);
  const [price, setPrice] = useState(typed(product?.price));
  const [priceCurrency, setPriceCurrency] = useState(product?.price?.currency ?? null);
  const [weightKg, setWeightKg] = useState(product?.weightKg ? String(product.weightKg) : "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const amount = (text: string, currency: string): Amount | null =>
    text === "" ? null : { amount: Math.round(Number(text) * minorFactor(currency)), currency };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError(dict.validation.required);
    if (Number(cost) < 0 || Number(price) < 0 || Number(weightKg) < 0) return setError(t.invalid);
    setError(null);
    setSubmitting(true);
    const body = {
      name: name.trim(),
      cost: amount(cost, costCurrency ?? base),
      price: amount(price, priceCurrency ?? base),
      weightKg: Math.round(Number(weightKg) * 1000) / 1000 || null,
    };
    try {
      if (product) await authedApi(`/products/${product.id}`, { method: "PATCH", body });
      else await authedApi("/products", { body });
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
      <Field label={t.product} value={name} onChange={(e) => setName(e.target.value)} />
      <AmountField
        dict={dict}
        label={t.cost}
        amount={cost}
        currency={costCurrency ?? base}
        onAmount={setCost}
        onCurrency={setCostCurrency}
      />
      <AmountField
        dict={dict}
        label={t.price}
        amount={price}
        currency={priceCurrency ?? base}
        onAmount={setPrice}
        onCurrency={setPriceCurrency}
      />
      <Field
        label={t.pieceWeight}
        type="number"
        min="0"
        step="any"
        value={weightKg}
        onChange={(e) => setWeightKg(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {product ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
