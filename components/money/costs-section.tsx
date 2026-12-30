"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { useState, type FormEvent } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { CURRENCIES, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { Paginated } from "@/lib/pagination";
import { RateField, toRate, type RateValue } from "./rate-field";

type Dict = Pick<Dictionary, "money" | "errors" | "master">;

interface Cost {
  id: string;
  label: string;
  amount: number;
  currency: string;
  baseAmount: number;
  baseCurrency: string;
  createdBy: string;
}

/** Customs, delivery and other spending on one ticket or shipment. Owner and admin only. */
export function CostsSection({
  dict,
  lang,
  title,
  hint,
  path,
  priceCurrency,
  onChanged,
}: {
  dict: Dict;
  lang: string;
  title: string;
  hint?: string;
  /** Of the costs, e.g. "/tickets/<id>/costs". */
  path: string;
  /** Of the price the customer pays them on top of. */
  priceCurrency?: string;
  onChanged?: () => void;
}) {
  const t = dict.money;
  const [version, setVersion] = useState(0);
  const [adding, setAdding] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const { data, error } = useApiResource<Paginated<Cost>>(
    `${path}?limit=100&sort=created`,
    dict.errors,
    version,
  );
  const changed = () => {
    setVersion((v) => v + 1);
    onChanged?.();
  };
  const money = (minor: number, currency: string) => formatMoney(minor, currency, lang);

  async function remove(id: string) {
    setFailure(null);
    try {
      await authedApi(`/costs/${id}/archive`, { method: "POST" });
      changed();
    } catch (err) {
      setFailure(errorMessage(err, dict.errors));
    }
  }

  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2 rounded-xl border border-line bg-background p-4 text-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        <Button size="sm" variant="outline" onClick={() => setAdding((v) => !v)}>
          {t.addCost}
        </Button>
      </div>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {(failure ?? error) && <Alert>{failure ?? error}</Alert>}
      {data?.items.length === 0 && !adding && <p className="text-muted">{t.noCosts}</p>}
      <ul className="divide-y divide-line">
        {data?.items.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="font-medium break-words">{c.label}</p>
              <p className="text-xs text-muted">
                {money(c.amount, c.currency)}
                {c.currency !== c.baseCurrency &&
                  ` = ${money(c.baseAmount, c.baseCurrency)}`} · {c.createdBy}
              </p>
            </div>
            <RemoveButton
              words={dict.master}
              label={t.removeCost}
              onConfirm={() => void remove(c.id)}
            />
          </li>
        ))}
      </ul>
      {adding && (
        <CostForm
          dict={dict}
          path={path}
          priceCurrency={priceCurrency}
          onDone={() => {
            setAdding(false);
            changed();
          }}
        />
      )}
    </section>
  );
}

function CostForm({
  dict,
  path,
  priceCurrency,
  onDone,
}: {
  dict: Dict;
  path: string;
  priceCurrency?: string;
  onDone: () => void;
}) {
  const t = dict.money;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const base = settings?.baseCurrency;
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const [rates, setRates] = useState<Record<string, RateValue>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const currency = chosen ?? base ?? "EGP";
  // Every currency the amount has to be converted into: the company's and the price's.
  const others = base
    ? [...new Set([base, priceCurrency ?? base])].filter((c) => c !== currency)
    : [];
  const keyOf = (other: string) => `${currency}:${other}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const confirmed = others.every((other) => toRate(rates[keyOf(other)]));
    if (!label.trim() || !(Number(amount) > 0) || !confirmed) return setError(t.incomplete);
    const rateTo = (other?: string) =>
      other && others.includes(other) ? toRate(rates[keyOf(other)]) : null;
    setSubmitting(true);
    try {
      await authedApi(path, {
        body: {
          label: label.trim(),
          amount: Math.round(Number(amount) * minorFactor(currency)),
          currency,
          rate: rateTo(base),
          // One rate is enough when the price is in the company's currency.
          priceRate: priceCurrency === base ? null : rateTo(priceCurrency),
        },
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 border-t border-line pt-3">
      {error && <Alert>{error}</Alert>}
      <Field label={t.costLabel} value={label} onChange={(e) => setLabel(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t.amount}
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Select label={t.currency} value={currency} onChange={(e) => setChosen(e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>
      {others.map((other) => (
        <RateField
          key={keyOf(other)}
          dict={dict}
          pairKey={keyOf(other)}
          // Read naturally: one foreign unit is so many of the company's currency.
          from={currency === base ? other : currency}
          to={currency === base ? currency : other}
          value={rates[keyOf(other)]}
          setRates={setRates}
        />
      ))}
      <Button type="submit" size="sm" className="self-end" loading={submitting} disabled={!base}>
        {t.addCost}
      </Button>
    </form>
  );
}
