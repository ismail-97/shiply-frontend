"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { formatQuantity, isQuantity, quantityStep, toQuantity } from "@/components/goods/unit";
import { FormFooter } from "@/components/stock/form-footer";
import { LOSS_REASONS } from "@/components/stock/types";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { sourceName, type Order, type OrdersDict, type ReturnOutcome } from "./types";

/** Part of an order comes back, or with `all` everything left of it, which cancels it. */
export function ReturnForm({
  dict,
  lang,
  order,
  all,
  onDone,
}: {
  dict: OrdersDict;
  lang: string;
  order: Order;
  all: boolean;
  onDone: () => void;
}) {
  const t = dict.orders;
  const lines = order.lines
    .map((l) => ({ ...l, left: toQuantity(String(l.quantity - l.returned)) }))
    .filter((l) => l.left > 0);
  const [parts, setParts] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<ReturnOutcome | "">("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const given = lines
      .map((l) => ({ ...l, text: all ? String(l.left) : (parts[l.id] ?? "") }))
      .filter((l) => l.text !== "" && Number(l.text) !== 0);
    if (given.length === 0) return setError(t.nothingReturned);
    if (given.some((l) => l.unit === "unit" && !Number.isInteger(Number(l.text))))
      return setError(dict.errors.QUANTITY_NOT_WHOLE);
    if (given.some((l) => !isQuantity(l.text, l.unit) || Number(l.text) > l.left))
      return setError(dict.errors.RETURN_TOO_MUCH);
    if (!outcome) return setError(t.chooseOutcome);
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(`/orders/${order.id}/returns`, {
        body: {
          lines: given.map((l) => ({ lineId: l.id, quantity: toQuantity(l.text) })),
          outcome,
          note: note.trim() || null,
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
      {!all &&
        lines.map((l) => (
          <Field
            key={l.id}
            label={`${l.product.name} · ${sourceName(l.ticket, dict, lang)}`}
            hint={format(t.upTo, { quantity: formatQuantity(l.left, l.unit, lang) })}
            type="number"
            min="0"
            max={l.left}
            step={quantityStep(l.unit)}
            value={parts[l.id] ?? ""}
            onChange={(e) => setParts((p) => ({ ...p, [l.id]: e.target.value }))}
          />
        ))}
      <Select
        label={t.outcome}
        value={outcome}
        onChange={(e) => setOutcome(e.target.value as ReturnOutcome)}
      >
        <option value="" disabled>
          {t.chooseOutcome}
        </option>
        <option value="stock">{t.backToStock}</option>
        {LOSS_REASONS.map((r) => (
          <option key={r} value={r}>
            {format(t.lost, { reason: dict.stock[r] })}
          </option>
        ))}
      </Select>
      <Field
        label={dict.stock.note}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <FormFooter dict={dict} submit={all ? t.cancelOrder : t.return} loading={submitting} />
    </form>
  );
}
