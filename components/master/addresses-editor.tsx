"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryName, useCountries } from "@/hooks/use-countries";
import type { AddressItem, MasterDict } from "./types";

export interface AddressRow {
  label: string;
  countryCode: string;
  city: string;
  line: string;
  notes: string;
  isDefault: boolean;
}

export const toAddressRows = (items: AddressItem[]): AddressRow[] =>
  items.map((a) => ({
    ...a,
    label: a.label ?? "",
    city: a.city ?? "",
    notes: a.notes ?? "",
  }));

/** Rows with no address line are dropped; exactly one row ends up as the default. */
export function toAddressPayload(rows: AddressRow[]) {
  const kept = rows.filter((r) => r.line.trim());
  const hasDefault = kept.some((r) => r.isDefault);
  return kept.map((r, i) => ({
    label: r.label.trim() || null,
    countryCode: r.countryCode,
    city: r.city.trim() || null,
    line: r.line.trim(),
    notes: r.notes.trim() || null,
    isDefault: hasDefault ? r.isDefault : i === 0,
  }));
}

const input =
  "h-9 w-full rounded-lg border border-line bg-transparent px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

export function AddressesEditor({
  dict,
  lang,
  rows,
  onChange,
}: {
  dict: MasterDict["master"];
  lang: string;
  rows: AddressRow[];
  onChange: (rows: AddressRow[]) => void;
}) {
  const countries = useCountries();
  const update = (i: number, patch: Partial<AddressRow>) =>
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
      <legend className="mb-1 text-sm font-medium">{dict.addresses}</legend>
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 rounded-lg border border-line p-2 sm:grid-cols-2">
          <select
            aria-label={dict.country}
            className={input}
            value={r.countryCode}
            onChange={(e) => update(i, { countryCode: e.target.value })}
          >
            <option value="">{dict.chooseCountry}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c, lang)}
              </option>
            ))}
          </select>
          <input
            aria-label={dict.city}
            placeholder={dict.city}
            className={input}
            value={r.city}
            onChange={(e) => update(i, { city: e.target.value })}
          />
          <input
            aria-label={dict.addressLine}
            placeholder={dict.addressLine}
            className={`${input} sm:col-span-2`}
            value={r.line}
            onChange={(e) => update(i, { line: e.target.value })}
          />
          <input
            aria-label={dict.addressLabel}
            placeholder={dict.addressLabel}
            className={input}
            value={r.label}
            onChange={(e) => update(i, { label: e.target.value })}
          />
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="radio"
                name="default-address"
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
            {
              label: "",
              countryCode: "",
              city: "",
              line: "",
              notes: "",
              isDefault: rows.length === 0,
            },
          ])
        }
      >
        <Plus aria-hidden className="size-4" />
        {dict.addAddress}
      </Button>
    </fieldset>
  );
}
