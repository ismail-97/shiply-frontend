"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FilePicker, type PickedFile } from "@/components/files/file-picker";
import { uploadFile } from "@/components/files/upload";
import { CURRENCIES, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { RateField, type RateValue } from "./rate-field";

const today = () => new Date().toLocaleDateString("en-CA");

/** Records money received for a shipment or an order, or given back. */
export function PaymentForm({
  dict,
  lang,
  path,
  currency: owedIn,
  balance,
  words = {
    balance: dict.money.balance,
    all: dict.money.payAll,
    submit: dict.money.pay,
    done: dict.money.recorded,
  },
  onDone,
}: {
  dict: ShipmentsDict;
  lang: string;
  /** Where it is recorded, e.g. "/shipments/<id>/payments". */
  path: string;
  currency: string;
  /** What is still to be paid, or given back. */
  balance: number;
  words?: { balance: string; all: string; submit: string; done: string };
  onDone: () => void;
}) {
  const t = dict.money;
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const [currency, setCurrency] = useState(owedIn);
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  const [rates, setRates] = useState<Record<string, RateValue>>({});
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const base = settings?.baseCurrency;

  // Every currency the amount has to be converted into: the one owed in and the company's.
  const others = base ? [...new Set([owedIn, base])].filter((c) => c !== currency) : [];
  const keyOf = (other: string) => `${currency}:${other}`;

  /** The balance in the chosen currency, rounded up so it settles the invoice. */
  function fullBalance(): string | null {
    let major = balance / minorFactor(owedIn);
    if (currency !== owedIn) {
      const rate = rates[keyOf(owedIn)];
      if (!rate || !(Number(rate.value) > 0)) return null;
      major = rate.from === owedIn ? major * Number(rate.value) : major / Number(rate.value);
    }
    const factor = minorFactor(currency);
    return String(Math.ceil(major * factor - 1e-6) / factor);
  }
  const full = fullBalance();

  /** The payment stands even when a file fails: it can be added from the list of payments. */
  async function upload(paymentId: string) {
    const failed: string[] = [];
    for (const { file } of files)
      await uploadFile("payment", paymentId, file, dict.files.uploadFailed).catch(() =>
        failed.push(file.name),
      );
    if (failed.length > 0) toast.error(format(t.filesNotAdded, { names: failed.join(", ") }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const confirmed = others.map((other) => rates[keyOf(other)]);
    const complete = confirmed.every((r) => r && Number(r.value) > 0);
    if (!(Number(amount) > 0) || !paidOn || !complete) return setError(t.incomplete);

    setSubmitting(true);
    try {
      const { id } = await authedApi<{ id: string }>(path, {
        body: {
          amount: Math.round(Number(amount) * minorFactor(currency)),
          currency,
          rates: confirmed.map((r) => ({ from: r.from, to: r.to, rate: Number(r.value) })),
          paidOn,
          note: note.trim() || null,
        },
      });
      await upload(id);
      toast.success(words.done);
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
        {words.balance}: {formatMoney(balance, owedIn, lang)}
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
          {words.all}
        </Button>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <DateField label={t.paidOn} value={paidOn} onChange={setPaidOn} />
        <Field label={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <FilePicker dict={dict} lang={lang} files={files} setFiles={setFiles} disabled={submitting} />

      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting} disabled={!base}>
          {words.submit}
        </Button>
      </div>
    </form>
  );
}
