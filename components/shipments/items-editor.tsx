"use client";

import { CategoryForm } from "@/components/master/category-form";
import { formatKg } from "@/components/travel/format";
import { CreateButton } from "@/components/ui/create-button";
import { RemoveButton } from "@/components/ui/remove-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { BriefRow, DoneButton, useOpenRows } from "./brief-row";
import { useCanCreate } from "./create-buttons";
import { emptyItem, isValidItem, type Category, type ItemRow } from "./item-rows";

export function ItemsEditor({
  dict,
  lang,
  rows,
  categories,
  onChange,
  onCategory,
}: {
  dict: ShipmentsDict;
  lang: string;
  rows: ItemRow[];
  categories: Category[];
  onChange: (rows: ItemRow[]) => void;
  /** A category was created here. */
  onCategory: (category: Category) => void;
}) {
  const t = dict.shipments;
  const canCreate = useCanCreate();
  const open = useOpenRows(rows, isValidItem);
  const remove = (key: string) => onChange(rows.filter((r) => r.key !== key));
  const set = (key: string, patch: Partial<ItemRow>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold">{t.items}</legend>
      {rows.map((row) =>
        !open.isOpen(row) ? (
          <BriefRow
            key={row.key}
            dict={dict}
            name={[row.categoryName, row.description.trim()].filter(Boolean).join(" · ")}
            details={`× ${row.quantity} · ${formatKg(Number(row.weightKg), lang)}`}
            onEdit={() => open.edit(row.key)}
            onRemove={() => remove(row.key)}
          />
        ) : (
          <div
            key={row.key}
            role="group"
            aria-label={row.categoryName || t.category}
            className="flex flex-col gap-3 rounded-lg border border-line p-3"
          >
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <Select
                  label={t.category}
                  value={row.categoryId}
                  onChange={(e) =>
                    set(row.key, {
                      categoryId: e.target.value,
                      categoryName: categories.find((c) => c.id === e.target.value)?.name ?? "",
                    })
                  }
                >
                  <option value="">{t.chooseCategory}</option>
                  {row.categoryId && !categories.some((c) => c.id === row.categoryId) && (
                    <option value={row.categoryId}>{row.categoryName}</option>
                  )}
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              {canCreate && (
                <CreateButton label={dict.categories.new}>
                  {(close) => (
                    <CategoryForm
                      dict={dict}
                      onDone={(created) => {
                        onCategory(created);
                        set(row.key, { categoryId: created.id, categoryName: created.name });
                        close();
                      }}
                    />
                  )}
                </CreateButton>
              )}
              <RemoveButton
                words={dict.master}
                label={dict.master.remove}
                name={row.categoryName}
                onConfirm={() => remove(row.key)}
              />
              <DoneButton
                label={t.doneRow}
                disabled={!isValidItem(row)}
                onClick={() => open.fold(row.key)}
              />
            </div>
            <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-3">
              <div className="max-sm:col-span-2">
                <Field
                  label={t.description}
                  value={row.description}
                  onChange={(e) => set(row.key, { description: e.target.value })}
                />
              </div>
              <Field
                label={t.quantity}
                type="number"
                min="1"
                step="1"
                value={row.quantity}
                onChange={(e) => set(row.key, { quantity: e.target.value })}
              />
              <Field
                label={t.weightKg}
                type="number"
                min="0.01"
                step="0.01"
                value={row.weightKg}
                onChange={(e) => set(row.key, { weightKg: e.target.value })}
              />
            </div>
          </div>
        ),
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => {
          const row = emptyItem();
          onChange([...rows, row]);
          open.edit(row.key);
        }}
      >
        {t.addItem}
      </Button>
    </fieldset>
  );
}
