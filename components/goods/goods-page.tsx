"use client";

import { useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { ArchivedFilter } from "@/components/master/archived-filter";
import { RowActions } from "@/components/master/row-actions";
import { canEditMasterData, type MasterDict } from "@/components/master/types";
import { formatKg, formatMoney } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useSession } from "@/lib/auth/session";
import { ProductForm } from "./product-form";
import { perUnit } from "./unit";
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
  const money = (a: Amount | null | undefined, r: Product) =>
    a ? `${formatMoney(a.amount, a.currency, lang)} ${perUnit(dict.money, r.unit)}` : "—";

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
    ...(canEdit
      ? [{ key: "cost", header: t.costShort, cell: (r: Product) => money(r.cost, r) }]
      : []),
    { key: "price", header: t.priceShort, cell: (r) => money(r.price, r) },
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
