"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AmountField } from "@/components/goods/amount-field";
import { amountOf, costLabel, formatQuantity, perUnit } from "@/components/goods/unit";
import { GoodsTotals } from "@/components/goods/totals";
import type { GoodsCost, GoodsCosts } from "@/components/goods/types";
import { RateField, toRate } from "@/components/money/rate-field";
import { formatKg, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { Shipment, ShipmentGoods, ShipmentsDict } from "@/lib/shipments/types";
import { ToStockForm } from "./to-stock-form";
import { pairOf, savedRates, type Rates } from "./goods-rows";

/** The goods of a shipment. With `costs`, which only owner and admin get, also what is left. */
export function GoodsList({
  dict,
  lang,
  shipment,
  costs,
  action,
  onChanged,
  onArchived,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipment: Shipment;
  costs: GoodsCosts | null;
  /** Sits beside the heading. */
  action?: ReactNode;
  onChanged: () => void;
  /** Its last goods went to the stock, so the shipment was archived. */
  onArchived: () => void;
}) {
  const t = dict.goods;
  const { goods } = shipment;
  const currency = shipment.goodsCurrency!;
  const [editing, setEditing] = useState<ShipmentGoods | null>(null);
  const [moving, setMoving] = useState<ShipmentGoods | null>(null);
  const totalKg = goods.reduce((sum, g) => sum + (g.weightKg ?? 0), 0);
  const costOf = (g: ShipmentGoods) => costs?.lines.find((l) => l.id === g.id)?.cost ?? null;

  return (
    <section
      aria-label={t.title}
      className="rounded-xl border border-line bg-background p-4 text-sm"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold">
          {t.title}
          {goods.length > 0 && ` · ${formatKg(totalKg, lang)}`}
        </h2>
        {action}
      </div>
      {goods.length === 0 ? (
        <p className="text-muted">{t.none}</p>
      ) : (
        <ul className="divide-y divide-line">
          {goods.map((g) => {
            const cost = costOf(g);
            return (
              <li key={g.id} className="flex justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="font-medium break-words">{g.productName}</p>
                  <p className="text-xs text-muted">
                    {formatQuantity(g.quantity, g.unit, lang)} ·{" "}
                    {formatMoney(g.price, currency, lang)} {perUnit(dict.money, g.unit)}
                    {g.unit === "unit" && g.weightKg !== null && ` · ${formatKg(g.weightKg, lang)}`}
                  </p>
                  {costs && (
                    <p className="flex flex-wrap items-center gap-x-2 text-xs">
                      {cost ? (
                        <span className="text-muted">
                          {costLabel(t, g.unit)}: {formatMoney(cost.amount, cost.currency, lang)}
                          {cost.currency !== cost.baseCurrency &&
                            ` · ${t.totalCost}: ${formatMoney(cost.baseAmount, cost.baseCurrency, lang)}`}
                        </span>
                      ) : (
                        <span className="text-danger">{t.noCost}</span>
                      )}
                      {/* The rest is fixed by the first payment; the cost can still be put right. */}
                      {shipment.priceLocked && (
                        <button
                          type="button"
                          onClick={() => setEditing(g)}
                          className="rounded font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          {t.setCost}
                        </button>
                      )}
                      {!shipment.archivedAt && (
                        <button
                          type="button"
                          onClick={() => setMoving(g)}
                          className="rounded font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          {t.toStock}
                        </button>
                      )}
                    </p>
                  )}
                </div>
                <span className="shrink-0">
                  {formatMoney(amountOf(g.price, g.quantity), currency, lang)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {costs && goods.length > 0 && (
        <div className="mt-2">
          <GoodsTotals
            dict={dict}
            lang={lang}
            currency={currency}
            lines={goods.map((g) => ({ quantity: g.quantity, price: g.price, cost: costOf(g) }))}
          />
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && costs && (
          <DialogContent title={t.setCost} description={editing.productName}>
            <CostForm
              dict={dict}
              label={costLabel(t, editing.unit)}
              path={`/shipments/${shipment.id}/goods/${editing.id}/cost`}
              base={costs.baseCurrency}
              cost={costOf(editing)}
              onDone={() => {
                setEditing(null);
                onChanged();
              }}
            />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={moving !== null} onOpenChange={(o) => !o && setMoving(null)}>
        {moving && (
          <DialogContent title={t.toStock} description={moving.productName}>
            <ToStockForm
              dict={dict}
              shipment={shipment}
              line={moving}
              hasCost={costOf(moving) !== null}
              onDone={(shipmentArchived) => {
                setMoving(null);
                onChanged();
                if (shipmentArchived) onArchived();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

function CostForm({
  dict,
  label,
  path,
  base,
  cost,
  onDone,
}: {
  dict: ShipmentsDict;
  label: string;
  path: string;
  base: string;
  cost: GoodsCost | null;
  onDone: () => void;
}) {
  const t = dict.goods;
  const [amount, setAmount] = useState(
    cost ? String(cost.amount / minorFactor(cost.currency)) : "",
  );
  const [currency, setCurrency] = useState(cost?.currency ?? base);
  const [rates, setRates] = useState<Rates>(() =>
    savedRates({ baseCurrency: base, lines: [{ id: "", cost }] }),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const pair = pairOf(currency, base);
  const foreign = currency !== base;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const rate = foreign ? toRate(rates[pair]) : null;
    if (amount === "" || !(Number(amount) >= 0)) return setError(t.invalid);
    if (foreign && !rate) return setError(dict.errors.RATE_REQUIRED);
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(path, {
        method: "PUT",
        body: {
          cost: { amount: Math.round(Number(amount) * minorFactor(currency)), currency, rate },
        },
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
      <AmountField
        dict={dict}
        label={label}
        amount={amount}
        currency={currency}
        onAmount={setAmount}
        onCurrency={setCurrency}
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
