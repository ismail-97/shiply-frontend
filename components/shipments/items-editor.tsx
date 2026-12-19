"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { emptyItem, type Category, type ItemRow } from "./item-rows";

export function ItemsEditor({
  dict,
  rows,
  categories,
  onChange,
}: {
  dict: ShipmentsDict;
  rows: ItemRow[];
  categories: Category[];
  onChange: (rows: ItemRow[]) => void;
}) {
  const t = dict.shipments;
  const set = (key: string, patch: Partial<ItemRow>) =>
    onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold">{t.items}</legend>
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid items-end gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1.2fr_1.6fr_5rem_6rem_auto]"
        >
          <Select
            label={t.category}
            value={row.categoryId}
            onChange={(e) => set(row.key, { categoryId: e.target.value })}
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
          <Field
            label={t.description}
            value={row.description}
            onChange={(e) => set(row.key, { description: e.target.value })}
          />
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
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.master.remove}
            onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => onChange([...rows, emptyItem()])}
      >
        {t.addItem}
      </Button>
    </fieldset>
  );
}
