"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { Plus } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { PriceUnit, Quote } from "@/lib/money/types";
import type { ShipmentsDict } from "@/lib/shipments/types";

const input =
  "h-9 w-full rounded-lg border border-line bg-transparent px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

/** Line prices and discounts or fees typed by hand, per category. */
export function AdjustForm({
  dict,
  shipmentId,
  quote,
  onDone,
}: {
  dict: ShipmentsDict;
  shipmentId: string;
  quote: Quote;
  onDone: () => void;
}) {
  const t = dict.money;
  const factor = minorFactor(quote.currency);
  const [prices, setPrices] = useState(() => {
    // Goods have a price of their own.
    const items = quote.lines.filter((l) => l.kind === "item");
    const byCategory = new Map(items.map((l) => [l.categoryId!, l]));
    return [...byCategory.values()].map((l) => ({
      categoryId: l.categoryId!,
      name: l.categoryName,
      unit: (l.unit ?? "kg") as PriceUnit,
      amount: l.manual ? String(l.unitAmount! / factor) : "",
    }));
  });
  const nextKey = useRef(quote.adjustments.length);
  const [extras, setExtras] = useState(() =>
    quote.adjustments.map((a, key) => ({ key, label: a.label, amount: String(a.amount / factor) })),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const setPrice = (i: number, patch: object) =>
    setPrices((all) => all.map((p, n) => (n === i ? { ...p, ...patch } : p)));
  const setExtra = (key: number, patch: object) =>
    setExtras((all) => all.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const minor = (text: string) => Math.round(Number(text) * factor);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(`/shipments/${shipmentId}/pricing`, {
        method: "PUT",
        body: {
          overrides: prices
            .filter((p) => p.amount !== "")
            .map((p) => ({ categoryId: p.categoryId, unit: p.unit, amount: minor(p.amount) })),
          adjustments: extras
            .filter((x) => x.label.trim() && Number(x.amount))
            .map((x) => ({ label: x.label.trim(), amount: minor(x.amount) })),
        },
      });
      toast.success(dict.master.saved);
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      {prices.map((p, i) => (
        <fieldset key={p.categoryId} className="flex items-center gap-2">
          <legend className="mb-1 text-sm font-medium">{p.name}</legend>
          <input
            type="number"
            min="0"
            step="any"
            aria-label={`${t.amount}: ${p.name}`}
            placeholder={`${t.amount} (${quote.currency})`}
            className={input}
            value={p.amount}
            onChange={(e) => setPrice(i, { amount: e.target.value })}
          />
          <select
            aria-label={`${t.unit}: ${p.name}`}
            className={`${input} max-w-36`}
            value={p.unit}
            onChange={(e) => setPrice(i, { unit: e.target.value })}
          >
            <option value="kg">{t.perKg}</option>
            <option value="unit">{t.perUnit}</option>
          </select>
        </fieldset>
      ))}

      {extras.map((x) => (
        <div key={x.key} className="flex items-center gap-2">
          <input
            aria-label={t.label}
            placeholder={t.label}
            className={input}
            value={x.label}
            onChange={(e) => setExtra(x.key, { label: e.target.value })}
          />
          <input
            type="number"
            step="any"
            aria-label={t.amount}
            placeholder={t.amount}
            className={`${input} max-w-36`}
            value={x.amount}
            onChange={(e) => setExtra(x.key, { amount: e.target.value })}
          />
          <RemoveButton
            words={dict.master}
            label={t.remove}
            onConfirm={() => setExtras((all) => all.filter((y) => y.key !== x.key))}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() =>
          setExtras((all) => [...all, { key: nextKey.current++, label: "", amount: "" }])
        }
      >
        <Plus aria-hidden className="size-4" />
        {t.addAdjustment}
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
