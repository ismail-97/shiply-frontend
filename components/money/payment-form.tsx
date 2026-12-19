"use client";

import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { toast } from "sonner";
import { CURRENCIES, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Quote, Rate } from "@/lib/money/types";
import type { ShipmentsDict } from "@/lib/shipments/types";

interface RateValue {
  from: string;
  to: string;
  value: string;
}

const today = () => new Date().toLocaleDateString("en-CA");

export function PaymentForm({
  dict,
  lang,
  shipmentId,
  quote,
  onDone,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipmentId: string;
  quote: Quote;
  onDone: () => void;
}) {
  const t = dict.money;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const [currency, setCurrency] = useState(quote.currency);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  const [rates, setRates] = useState<Record<string, RateValue>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const base = settings?.baseCurrency;

  // Every currency the amount has to be converted into: the invoice's and the company's.
  const others = base ? [...new Set([quote.currency, base])].filter((c) => c !== currency) : [];
  const keyOf = (other: string) => `${currency}:${other}`;
  const balance = quote.balance ?? 0;

  /** The balance in the chosen currency, rounded up so it settles the invoice. */
  function fullBalance(): string | null {
    let major = balance / minorFactor(quote.currency);
    if (currency !== quote.currency) {
      const rate = rates[keyOf(quote.currency)];
      if (!rate || !(Number(rate.value) > 0)) return null;
      major =
        rate.from === quote.currency ? major * Number(rate.value) : major / Number(rate.value);
    }
    const factor = minorFactor(currency);
    return String(Math.ceil(major * factor - 1e-6) / factor);
  }
  const full = fullBalance();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const confirmed = others.map((other) => rates[keyOf(other)]);
    const complete = confirmed.every((r) => r && Number(r.value) > 0);
    if (!(Number(amount) > 0) || !paidOn || !complete) return setError(t.incomplete);

    setSubmitting(true);
    try {
      await authedApi(`/shipments/${shipmentId}/payments`, {
        body: {
          amount: Math.round(Number(amount) * minorFactor(currency)),
          currency,
          rates: confirmed.map((r) => ({ from: r.from, to: r.to, rate: Number(r.value) })),
          paidOn,
          note: note.trim() || null,
        },
      });
      toast.success(t.recorded);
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
      <p className="text-sm text-muted">
        {t.balance}: {formatMoney(balance, quote.currency, lang)}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t.amount}
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Select label={t.currency} value={currency} onChange={(e) => setCurrency(e.target.value)}>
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

      {full !== null && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setAmount(full)}
        >
          {t.payAll}
        </Button>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label={t.paidOn}
          type="date"
          value={paidOn}
          onChange={(e) => setPaidOn(e.target.value)}
        />
        <Field label={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting} disabled={!base}>
          {t.pay}
        </Button>
      </div>
    </form>
  );
}

/** One rate to confirm, prefilled with the one last used for the same pair. */
function RateField({
  dict,
  pairKey,
  from,
  to,
  value,
  setRates,
}: {
  dict: ShipmentsDict;
  pairKey: string;
  from: string;
  to: string;
  value?: RateValue;
  setRates: Dispatch<SetStateAction<Record<string, RateValue>>>;
}) {
  const t = dict.money;
  const [last, setLast] = useState<Rate | null>(null);
  const shown = value ?? { from, to, value: "" };
  const change = (next: RateValue) => setRates((all) => ({ ...all, [pairKey]: next }));

  useEffect(() => {
    const controller = new AbortController();
    authedApi<{ rate: Rate | null }>(`/exchange-rates/latest?from=${from}&to=${to}`, {
      signal: controller.signal,
    })
      .then(({ rate }) => {
        setLast(rate);
        if (!rate) return;
        const offered = { from: rate.from, to: rate.to, value: String(rate.rate) };
        // Offered only while the field is untouched; what the person typed stays.
        setRates((all) => (all[pairKey] ? all : { ...all, [pairKey]: offered }));
      })
      .catch(() => undefined); // without a suggestion the rate is simply typed
    return () => controller.abort();
  }, [from, to, pairKey, setRates]);

  return (
    <div className="flex items-end gap-2">
      <div className="flex-1">
        <Field
          label={format(t.rate, { from: shown.from, to: shown.to })}
          hint={last ? format(t.rateLast, { rate: last.rate }) : t.rateNew}
          type="number"
          min="0"
          step="any"
          value={shown.value}
          onChange={(e) => change({ ...shown, value: e.target.value })}
        />
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="mb-5"
        aria-label={t.swap}
        title={t.swap}
        onClick={() => change({ from: shown.to, to: shown.from, value: "" })}
      >
        <ArrowLeftRight aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
