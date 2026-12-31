"use client";

import type { Dispatch, SetStateAction } from "react";
import { AmountField } from "@/components/goods/amount-field";
import { ProductForm } from "@/components/goods/product-form";
import {
  amountOf,
  costLabel,
  formatQuantity,
  perUnit,
  priceLabel,
  quantityStep,
} from "@/components/goods/unit";
import { GoodsTotals } from "@/components/goods/totals";
import type { Product } from "@/components/goods/types";
import { RateField } from "@/components/money/rate-field";
import { CURRENCIES, formatKg, formatMoney, minorFactor } from "@/components/travel/format";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Button } from "@/components/ui/button";
import { CreateButton } from "@/components/ui/create-button";
import { Field } from "@/components/ui/field";
import { RemoveButton } from "@/components/ui/remove-button";
import { Select } from "@/components/ui/select";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { BriefRow, DoneButton, useOpenRows } from "./brief-row";
import { useCanCreate } from "./create-buttons";
import {
  emptyGoods,
  isValidGoods,
  pairOf,
  toLine,
  withProduct,
  withQuantity,
  type GoodsRow,
  type Rates,
} from "./goods-rows";

/** The goods bought and resold in a shipment. Costs show only to roles that may see them. */
export function GoodsEditor({
  dict,
  lang,
  rows,
  onChange,
  currency,
  onCurrency,
  base,
  rates,
  initialRates,
  setRates,
  seesCosts,
}: {
  dict: ShipmentsDict;
  lang: string;
  rows: GoodsRow[];
  onChange: (rows: GoodsRow[]) => void;
  /** What they are sold in. Unknown while it loads. */
  currency: string | undefined;
  onCurrency: (currency: string) => void;
  base: string | undefined;
  rates: Rates;
  initialRates: Rates;
  setRates: Dispatch<SetStateAction<Rates>>;
  seesCosts: boolean;
}) {
  const t = dict.goods;
  const canCreate = useCanCreate();
  const open = useOpenRows(rows, isValidGoods);
  const remove = (key: string) => onChange(rows.filter((r) => r.key !== key));
  const set = (key: string, next: (row: GoodsRow) => GoodsRow) =>
    onChange(rows.map((r) => (r.key === key ? next(r) : r)));
  const ready = currency !== undefined && base !== undefined;
  const foreign =
    ready && seesCosts
      ? [...new Set(rows.filter((r) => r.cost !== "").map((r) => r.costCurrency ?? base))].filter(
          (c) => c !== base,
        )
      : [];

  const brief = (row: GoodsRow) => {
    const { price, quantity } = toLine(row, {
      currency: currency!,
      base: base!,
      rates,
      initialRates,
    });
    const costCurrency = row.costCurrency ?? base!;
    return (
      <BriefRow
        key={row.key}
        dict={dict}
        name={row.productName}
        details={[
          formatQuantity(quantity, row.unit, lang),
          `${formatMoney(price, currency!, lang)} ${perUnit(dict.money, row.unit)}`,
          row.unit === "unit" && Number(row.weightKg) > 0 && formatKg(Number(row.weightKg), lang),
          seesCosts &&
            row.cost !== "" &&
            `${costLabel(t, row.unit)}: ${formatMoney(Math.round(Number(row.cost) * minorFactor(costCurrency)), costCurrency, lang)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        amount={formatMoney(amountOf(price, quantity), currency!, lang)}
        onEdit={() => open.edit(row.key)}
        onRemove={() => remove(row.key)}
      />
    );
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-semibold">{t.title}</legend>
      {rows.map((row) =>
        !open.isOpen(row) ? (
          ready && brief(row)
        ) : (
          <div
            key={row.key}
            role="group"
            aria-label={row.productName || t.product}
            className="flex flex-col gap-3 rounded-lg border border-line p-3"
          >
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <RemoteSelect<Product>
                  label={t.product}
                  path="/products?sort=name"
                  value={row.productId}
                  selectedLabel={row.productName}
                  searchLabel={dict.table.search}
                  emptyLabel={dict.table.noResults}
                  placeholder={t.choose}
                  toLabel={(p) => p.name}
                  onChange={(_id, _label, product) =>
                    set(row.key, (r) => withProduct(r, product, currency))
                  }
                  action={
                    canCreate && (
                      <CreateButton label={t.new} description={t.usualHint}>
                        {(close) => (
                          <ProductForm
                            dict={dict}
                            product={null}
                            onDone={(product) => {
                              set(row.key, (r) => withProduct(r, product, currency));
                              close();
                            }}
                          />
                        )}
                      </CreateButton>
                    )
                  }
                />
              </div>
              <RemoveButton
                words={dict.master}
                label={dict.master.remove}
                name={row.productName}
                onConfirm={() => remove(row.key)}
              />
              <DoneButton
                label={dict.shipments.doneRow}
                disabled={!isValidGoods(row)}
                onClick={() => open.fold(row.key)}
              />
            </div>
            <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-3">
              <Field
                label={row.unit === "kg" ? t.quantityKg : dict.shipments.quantity}
                type="number"
                min={quantityStep(row.unit)}
                step={quantityStep(row.unit)}
                value={row.quantity}
                onChange={(e) => set(row.key, (r) => withQuantity(r, e.target.value))}
              />
              {row.unit === "unit" && (
                <Field
                  label={t.lineWeight}
                  type="number"
                  min="0"
                  step="0.01"
                  value={row.weightKg}
                  onChange={(e) =>
                    set(row.key, (r) => ({ ...r, weightKg: e.target.value, pieceKg: null }))
                  }
                />
              )}
              <div className="max-sm:col-span-2">
                <Field
                  label={`${priceLabel(t, row.unit)}${currency ? ` (${currency})` : ""}`}
                  type="number"
                  min="0"
                  step="any"
                  value={row.price}
                  onChange={(e) => set(row.key, (r) => ({ ...r, price: e.target.value }))}
                />
              </div>
            </div>
            {seesCosts && base && (
              <AmountField
                dict={dict}
                label={costLabel(t, row.unit)}
                amount={row.cost}
                currency={row.costCurrency ?? base}
                onAmount={(cost) => set(row.key, (r) => ({ ...r, cost }))}
                onCurrency={(costCurrency) => set(row.key, (r) => ({ ...r, costCurrency }))}
              />
            )}
          </div>
        ),
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        disabled={!ready}
        onClick={() => {
          const row = emptyGoods();
          onChange([...rows, row]);
          open.edit(row.key);
        }}
      >
        {t.add}
      </Button>
      {rows.length > 0 && ready && (
        <>
          <Select label={t.currency} value={currency} onChange={(e) => onCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <p className="-mt-2 text-xs text-muted">{t.currencyHint}</p>
          {foreign.map((from) => {
            const pair = pairOf(from, base);
            return (
              <RateField
                key={pair}
                dict={dict}
                pairKey={pair}
                from={from}
                to={base}
                value={rates[pair]}
                setRates={setRates}
              />
            );
          })}
          {seesCosts ? (
            <GoodsTotals
              dict={dict}
              lang={lang}
              currency={currency}
              lines={rows.map((r) => toLine(r, { currency, base, rates, initialRates }))}
            />
          ) : (
            <p className="text-xs text-muted">{t.costByAdmin}</p>
          )}
        </>
      )}
    </fieldset>
  );
}
