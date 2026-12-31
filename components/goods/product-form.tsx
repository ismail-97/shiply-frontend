"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { MasterDict } from "@/components/master/types";
import { minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import type { PriceUnit } from "@/lib/money/types";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { AmountField } from "./amount-field";
import type { Amount, Product } from "./types";
import { costLabel, priceLabel } from "./unit";

const typed = (a: Amount | null | undefined) =>
  a ? String(a.amount / minorFactor(a.currency)) : "";

export function ProductForm({
  dict,
  product,
  onDone,
}: {
  dict: MasterDict & Pick<Dictionary, "goods" | "money">;
  product: Product | null;
  onDone: (saved: Product) => void;
}) {
  const t = dict.goods;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const base = settings?.baseCurrency ?? "EGP";
  const [name, setName] = useState(product?.name ?? "");
  const [unit, setUnit] = useState<PriceUnit>(product?.unit ?? "unit");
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
      unit,
      cost: amount(cost, costCurrency ?? base),
      price: amount(price, priceCurrency ?? base),
      weightKg: unit === "kg" ? null : Math.round(Number(weightKg) * 1000) / 1000 || null,
    };
    try {
      const saved = product
        ? await authedApi<Product>(`/products/${product.id}`, { method: "PATCH", body })
        : await authedApi<Product>("/products", { body });
      toast.success(dict.master.saved);
      onDone(saved);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <Field label={t.product} value={name} onChange={(e) => setName(e.target.value)} />
      <Select label={t.unit} value={unit} onChange={(e) => setUnit(e.target.value as PriceUnit)}>
        <option value="unit">{t.unitPiece}</option>
        <option value="kg">{t.unitKg}</option>
      </Select>
      <AmountField
        dict={dict}
        label={costLabel(t, unit)}
        amount={cost}
        currency={costCurrency ?? base}
        onAmount={setCost}
        onCurrency={setCostCurrency}
      />
      <AmountField
        dict={dict}
        label={priceLabel(t, unit)}
        amount={price}
        currency={priceCurrency ?? base}
        onAmount={setPrice}
        onCurrency={setPriceCurrency}
      />
      {unit === "unit" && (
        <Field
          label={t.pieceWeight}
          type="number"
          min="0"
          step="any"
          value={weightKg}
          onChange={(e) => setWeightKg(e.target.value)}
        />
      )}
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
