import type { Product } from "@/components/goods/types";
import { formatQuantity, priceLabel, quantityStep } from "@/components/goods/unit";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Field } from "@/components/ui/field";
import { RemoveButton } from "@/components/ui/remove-button";
import { Select } from "@/components/ui/select";
import { format } from "@/lib/i18n/format";
import type { PriceUnit } from "@/lib/money/types";
import {
  availableOf,
  lotsOf,
  withQuantity,
  withTaken,
  withUnit,
  type OrderRow,
} from "./order-rows";
import { sourceName, type OrdersDict } from "./types";

/** One product of an order, and which stock it comes from. */
export function OrderRowEditor({
  dict,
  lang,
  row,
  currency,
  onChange,
  onPick,
  onRemove,
}: {
  dict: OrdersDict;
  lang: string;
  row: OrderRow;
  currency: string;
  onChange: (row: OrderRow) => void;
  onPick: (product: Product | undefined) => void;
  onRemove?: () => void;
}) {
  const t = dict.orders;
  const lots = lotsOf(row);
  const mixed = new Set(row.lots?.map((l) => l.unit)).size > 1;

  return (
    <div
      role="group"
      aria-label={row.productName || dict.goods.product}
      className="flex flex-col gap-3 rounded-lg border border-line p-3"
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <RemoteSelect<Product>
            label={dict.goods.product}
            path="/products?sort=name"
            value={row.productId}
            selectedLabel={row.productName}
            searchLabel={dict.table.search}
            emptyLabel={dict.table.noResults}
            placeholder={dict.goods.choose}
            toLabel={(p) => p.name}
            onChange={(_id, _label, product) => onPick(product)}
          />
        </div>
        {onRemove && (
          <RemoveButton
            words={dict.master}
            label={dict.master.remove}
            name={row.productName}
            className="mb-1"
            onConfirm={onRemove}
          />
        )}
      </div>
      {row.lots?.length === 0 && <p className="text-sm text-danger">{t.noneLeft}</p>}
      {mixed && (
        <Select
          label={dict.goods.unit}
          value={row.unit}
          onChange={(e) => onChange(withUnit(row, e.target.value as PriceUnit, currency))}
        >
          <option value="unit">{dict.goods.unitPiece}</option>
          <option value="kg">{dict.goods.unitKg}</option>
        </Select>
      )}
      {lots.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={row.unit === "kg" ? dict.goods.quantityKg : dict.shipments.quantity}
              hint={format(t.inStock, {
                quantity: formatQuantity(availableOf(row), row.unit, lang),
              })}
              type="number"
              min="0"
              step={quantityStep(row.unit)}
              value={row.quantity}
              onChange={(e) => onChange(withQuantity(row, e.target.value))}
            />
            <Field
              label={`${priceLabel(dict.goods, row.unit)} (${currency})`}
              type="number"
              min="0"
              step="any"
              value={row.price}
              onChange={(e) => onChange({ ...row, price: e.target.value })}
            />
          </div>
          {lots.length === 1 ? (
            <p className="text-xs break-words text-muted">
              {dict.stock.from}: {sourceName(lots[0].ticket, dict, lang)}
            </p>
          ) : (
            <fieldset className="flex flex-col gap-2 rounded-lg bg-surface p-3">
              <legend className="sr-only">{t.takeFrom}</legend>
              <p className="text-xs text-muted">{t.takeFromHint}</p>
              {lots.map((lot) => {
                const source = sourceName(lot.ticket, dict, lang);
                return (
                  <label
                    key={lot.id}
                    className="grid grid-cols-[1fr_6rem] items-center gap-3 text-sm"
                  >
                    <span className="min-w-0 break-words">
                      {source}
                      <span className="block text-xs text-muted">
                        {format(t.inStock, {
                          quantity: formatQuantity(lot.available, lot.unit, lang),
                        })}
                      </span>
                    </span>
                    <input
                      type="number"
                      min="0"
                      max={lot.available}
                      step={quantityStep(lot.unit)}
                      value={row.taken[lot.id] ?? ""}
                      onChange={(e) => onChange(withTaken(row, lot.id, e.target.value))}
                      className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
                    />
                  </label>
                );
              })}
            </fieldset>
          )}
        </>
      )}
    </div>
  );
}
