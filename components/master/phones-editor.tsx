"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MasterDict, PhoneItem } from "./types";

export interface PhoneRow {
  number: string;
  label: string;
  isWhatsapp: boolean;
  isDefault: boolean;
}

export const toPhoneRows = (items: PhoneItem[]): PhoneRow[] =>
  items.map((p) => ({ ...p, label: p.label ?? "" }));

/** Blank rows are dropped; exactly one row ends up as the default. */
export function toPhonePayload(rows: PhoneRow[]) {
  const kept = rows.filter((r) => r.number.trim());
  const hasDefault = kept.some((r) => r.isDefault);
  return kept.map((r, i) => ({
    number: r.number.trim(),
    label: r.label.trim() || null,
    isWhatsapp: r.isWhatsapp,
    isDefault: hasDefault ? r.isDefault : i === 0,
  }));
}

const input =
  "h-9 w-full rounded-lg border border-line bg-transparent px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

export function PhonesEditor({
  dict,
  rows,
  onChange,
}: {
  dict: MasterDict["master"];
  rows: PhoneRow[];
  onChange: (rows: PhoneRow[]) => void;
}) {
  const update = (i: number, patch: Partial<PhoneRow>) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const makeDefault = (i: number) =>
    onChange(rows.map((r, idx) => ({ ...r, isDefault: idx === i })));
  const remove = (i: number) => {
    const next = rows.filter((_, idx) => idx !== i);
    if (next.length && !next.some((r) => r.isDefault)) next[0] = { ...next[0], isDefault: true };
    onChange(next);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{dict.phones}</legend>
      {rows.map((r, i) => (
        <div
          key={i}
          className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2"
        >
          <input
            aria-label={dict.phoneNumber}
            placeholder={dict.phoneNumber}
            dir="ltr"
            inputMode="tel"
            className={`${input} min-w-40 flex-1`}
            value={r.number}
            onChange={(e) => update(i, { number: e.target.value })}
          />
          <input
            aria-label={dict.phoneLabel}
            placeholder={dict.phoneLabel}
            className={`${input} w-28`}
            value={r.label}
            onChange={(e) => update(i, { label: e.target.value })}
          />
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={r.isWhatsapp}
              onChange={(e) => update(i, { isWhatsapp: e.target.checked })}
            />
            {dict.whatsapp}
          </label>
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="radio"
              name="default-phone"
              checked={r.isDefault}
              onChange={() => makeDefault(i)}
            />
            {dict.defaultItem}
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={dict.remove}
            onClick={() => remove(i)}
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
        onClick={() =>
          onChange([
            ...rows,
            { number: "", label: "", isWhatsapp: false, isDefault: rows.length === 0 },
          ])
        }
      >
        <Plus aria-hidden className="size-4" />
        {dict.addPhone}
      </Button>
    </fieldset>
  );
}
