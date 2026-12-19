"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { countryName, useCountries } from "@/hooks/use-countries";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { PriceUnit } from "@/lib/money/types";
import type { Paginated } from "@/lib/pagination";
import type { PriceList, PriceVersion, PricingDict } from "./types";

const input =
  "h-9 w-full rounded-lg border border-line bg-transparent px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

interface Row {
  key: number;
  categoryId: string;
  origin: string;
  destination: string;
  unit: PriceUnit;
  amount: string;
}

const emptyRow = (key: number): Row => ({
  key,
  categoryId: "",
  origin: "",
  destination: "",
  unit: "kg",
  amount: "",
});

/** A whole new set of prices, starting from the previous one. */
export function VersionForm({
  dict,
  lang,
  list,
  from,
  onDone,
}: {
  dict: PricingDict;
  lang: string;
  list: PriceList;
  from: PriceVersion | null;
  onDone: () => void;
}) {
  const t = dict.pricing;
  const countries = useCountries();
  const factor = minorFactor(list.currency);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [rows, setRows] = useState<Row[]>(
    () =>
      from?.items.map((i, key) => ({
        key,
        categoryId: i.categoryId ?? "",
        origin: i.originCountry ?? "",
        destination: i.destinationCountry ?? "",
        unit: i.unit,
        amount: String(i.amount / factor),
      })) ?? [emptyRow(0)],
  );
  const nextKey = useRef(rows.length);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authedApi<Paginated<{ id: string; name: string }>>("/categories?sort=name&limit=100")
      .then((res) => setCategories(res.items))
      .catch((err: unknown) => setError(errorMessage(err, dict.errors)));
  }, [dict.errors]);

  const update = (key: number, patch: Partial<Row>) =>
    setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const valid = rows.every(
      (r) => r.amount !== "" && Number(r.amount) >= 0 && !r.origin === !r.destination,
    );
    if (!effectiveFrom || rows.length === 0 || !valid) return setError(t.invalid);

    setSubmitting(true);
    try {
      await authedApi(`/price-lists/${list.id}/versions`, {
        body: {
          effectiveFrom,
          items: rows.map((r) => ({
            categoryId: r.categoryId || null,
            originCountry: r.origin || null,
            destinationCountry: r.destination || null,
            unit: r.unit,
            amount: Math.round(Number(r.amount) * factor),
          })),
        },
      });
      toast.success(dict.master.saved);
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  const countryOptions = countries.map((c) => (
    <option key={c.code} value={c.code}>
      {countryName(c, lang)}
    </option>
  ));

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <Field
        label={t.effectiveFrom}
        type="date"
        value={effectiveFrom}
        onChange={(e) => setEffectiveFrom(e.target.value)}
      />
      {rows.map((r) => (
        <div key={r.key} className="grid gap-2 rounded-lg border border-line p-2 sm:grid-cols-2">
          <select
            aria-label={t.category}
            className={`${input} sm:col-span-2`}
            value={r.categoryId}
            onChange={(e) => update(r.key, { categoryId: e.target.value })}
          >
            <option value="">{t.anyCategory}</option>
            {/* An archived category stays selectable on rows copied from the last version. */}
            {r.categoryId && !categories.some((c) => c.id === r.categoryId) && (
              <option value={r.categoryId}>
                {from?.items.find((i) => i.categoryId === r.categoryId)?.categoryName}
              </option>
            )}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label={t.origin}
            className={input}
            value={r.origin}
            onChange={(e) => update(r.key, { origin: e.target.value })}
          >
            <option value="">
              {t.origin}: {t.anyRoute}
            </option>
            {countryOptions}
          </select>
          <select
            aria-label={t.destination}
            className={input}
            value={r.destination}
            onChange={(e) => update(r.key, { destination: e.target.value })}
          >
            <option value="">
              {t.destination}: {t.anyRoute}
            </option>
            {countryOptions}
          </select>
          <input
            type="number"
            min="0"
            step="any"
            aria-label={dict.money.amount}
            placeholder={`${dict.money.amount} (${list.currency})`}
            className={input}
            value={r.amount}
            onChange={(e) => update(r.key, { amount: e.target.value })}
          />
          <div className="flex items-center gap-2">
            <select
              aria-label={dict.money.unit}
              className={input}
              value={r.unit}
              onChange={(e) => update(r.key, { unit: e.target.value as PriceUnit })}
            >
              <option value="kg">{dict.money.perKg}</option>
              <option value="unit">{dict.money.perUnit}</option>
            </select>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={dict.money.remove}
              onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}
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
        onClick={() => setRows((all) => [...all, emptyRow(nextKey.current++)])}
      >
        <Plus aria-hidden className="size-4" />
        {t.addPrice}
      </Button>

      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {dict.master.save}
        </Button>
      </div>
    </form>
  );
}
