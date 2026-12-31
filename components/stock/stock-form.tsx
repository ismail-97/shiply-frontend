"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AmountField } from "@/components/goods/amount-field";
import { ProductForm } from "@/components/goods/product-form";
import type { Amount, Product } from "@/components/goods/types";
import { costLabel, isQuantity, quantityStep, toQuantity } from "@/components/goods/unit";
import { RateField, toRate, type RateValue } from "@/components/money/rate-field";
import { minorFactor } from "@/components/travel/format";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { CreateButton } from "@/components/ui/create-button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { FormFooter } from "./form-footer";
import { LegSelect } from "./leg-select";
import type { StockDict, StockLeg, StockLot } from "./types";

const typed = (a: Amount | null | undefined) =>
  a ? String(a.amount / minorFactor(a.currency)) : "";
const minor = (text: string, currency: string) => Math.round(Number(text) * minorFactor(currency));

/** Adds stock, or corrects it: then the product stays what it is, and the ticket is changed apart. */
export function StockForm({
  dict,
  lang,
  lot,
  legs,
  onDone,
}: {
  dict: StockDict;
  lang: string;
  lot: StockLot | null;
  /** The flights of the ticket it comes on. Without them any flight, or none, can be picked. */
  legs?: StockLeg[];
  onDone: () => void;
}) {
  const t = dict.stock;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const base = settings?.baseCurrency;
  const [product, setProduct] = useState(lot && { ...lot.product, unit: lot.unit });
  const [leg, setLeg] = useState<StockLeg | null>(legs?.[0] ?? null);
  const [quantity, setQuantity] = useState(lot ? String(lot.quantity) : "");
  const [weightKg, setWeightKg] = useState(lot?.weightKg ? String(lot.weightKg) : "");
  const [cost, setCost] = useState(typed(lot?.cost));
  const [costCurrency, setCostCurrency] = useState(lot?.cost.currency ?? null);
  const [price, setPrice] = useState(typed(lot?.price));
  const [priceCurrency, setPriceCurrency] = useState(lot?.price?.currency ?? null);
  const savedRate = lot?.cost.rate;
  const [rates, setRates] = useState<Record<string, RateValue>>(() =>
    lot && savedRate
      ? {
          [`${lot.cost.currency}:${lot.cost.baseCurrency}`]: {
            from: savedRate.from,
            to: savedRate.to,
            value: String(savedRate.rate),
          },
        }
      : {},
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const unit = product?.unit ?? "unit";
  const currency = costCurrency ?? base ?? "EGP";
  const sellsIn = priceCurrency ?? base ?? "EGP";
  const pair = `${currency}:${base}`;
  const foreign = base !== undefined && currency !== base;

  function pick(p: Product | undefined) {
    setProduct(p ? { id: p.id, name: p.name, unit: p.unit } : null);
    if (!p) return;
    setCost(typed(p.cost));
    setCostCurrency(p.cost?.currency ?? null);
    setPrice(typed(p.price));
    setPriceCurrency(p.price?.currency ?? null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!product || cost === "" || !(Number(cost) >= 0)) return setError(t.incomplete);
    if (!isQuantity(quantity, unit))
      return setError(unit === "unit" ? dict.errors.QUANTITY_NOT_WHOLE : t.incomplete);
    if (Number(price) < 0 || Number(weightKg) < 0) return setError(dict.goods.invalid);
    const rate = foreign ? toRate(rates[pair]) : null;
    if (foreign && !rate) return setError(dict.errors.RATE_REQUIRED);
    const newCost = { amount: minor(cost, currency), currency, rate };
    const sameCost =
      lot?.cost.amount === newCost.amount &&
      lot.cost.currency === currency &&
      savedRate?.rate === rate?.rate &&
      savedRate?.from === rate?.from;
    const figures = {
      quantity: toQuantity(quantity),
      weightKg: unit === "unit" ? Math.round(Number(weightKg) * 100) / 100 || null : null,
      price: price === "" ? null : { amount: minor(price, sellsIn), currency: sellsIn },
    };
    setError(null);
    setSubmitting(true);
    try {
      if (lot)
        await authedApi(`/stock/${lot.id}`, {
          method: "PATCH",
          body: { ...figures, ...(!sameCost && { cost: newCost }) },
        });
      else
        await authedApi("/stock", {
          body: { productId: product.id, ticketLegId: leg?.id ?? null, ...figures, cost: newCost },
        });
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
      {!lot && (
        <RemoteSelect<Product>
          label={dict.goods.product}
          path="/products?sort=name"
          value={product?.id ?? ""}
          selectedLabel={product?.name}
          searchLabel={dict.table.search}
          emptyLabel={dict.table.noResults}
          placeholder={dict.goods.choose}
          toLabel={(p) => p.name}
          onChange={(_id, _label, p) => pick(p)}
          action={
            <CreateButton label={dict.goods.new} description={dict.goods.usualHint}>
              {(close) => (
                <ProductForm
                  dict={dict}
                  product={null}
                  onDone={(p) => {
                    pick(p);
                    close();
                  }}
                />
              )}
            </CreateButton>
          }
        />
      )}
      {!lot && legs && legs.length > 1 && (
        <Select
          label={t.flight}
          value={leg?.id}
          onChange={(e) => setLeg(legs.find((l) => l.id === e.target.value)!)}
        >
          {legs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </Select>
      )}
      {!lot && !legs && (
        <LegSelect dict={dict} lang={lang} leg={leg} hint={t.noTicketHint} onChange={setLeg} />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={unit === "kg" ? dict.goods.quantityKg : dict.shipments.quantity}
          type="number"
          min="0"
          step={quantityStep(unit)}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        {unit === "unit" && (
          <Field
            label={dict.goods.lineWeight}
            type="number"
            min="0"
            step="0.01"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
          />
        )}
      </div>
      <AmountField
        dict={dict}
        label={costLabel(dict.goods, unit)}
        amount={cost}
        currency={currency}
        onAmount={setCost}
        onCurrency={setCostCurrency}
      />
      {foreign && (
        <RateField
          key={pair}
          dict={dict}
          pairKey={pair}
          from={currency}
          to={base}
          value={rates[pair]}
          setRates={setRates}
        />
      )}
      <AmountField
        dict={dict}
        label={unit === "kg" ? t.suggestedKg : t.suggested}
        amount={price}
        currency={sellsIn}
        onAmount={setPrice}
        onCurrency={setPriceCurrency}
      />
      <FormFooter
        dict={dict}
        submit={lot ? dict.master.save : t.new}
        loading={submitting}
        disabled={!base}
      />
    </form>
  );
}
