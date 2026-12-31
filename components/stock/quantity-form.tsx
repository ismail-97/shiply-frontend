"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { formatQuantity, isQuantity, quantityStep, toQuantity } from "@/components/goods/unit";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { FormFooter } from "./form-footer";
import { LOSS_REASONS, type LossReason, type StockDict, type StockLot } from "./types";

/** Confirms how much of a lot arrived, or records how much of it was lost. */
export function QuantityForm({
  dict,
  lang,
  lot,
  kind,
  onDone,
}: {
  dict: StockDict;
  lang: string;
  lot: StockLot;
  kind: "arrive" | "lose";
  onDone: () => void;
}) {
  const t = dict.stock;
  const arriving = kind === "arrive";
  const [text, setText] = useState(arriving ? String(lot.quantity) : "");
  const [reason, setReason] = useState<LossReason>("expired");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const quantity = toQuantity(text);
  const missing = toQuantity(String(lot.quantity - quantity));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const none = arriving && text !== "" && quantity === 0;
    if (!none && lot.unit === "unit" && !Number.isInteger(Number(text)))
      return setError(dict.errors.QUANTITY_NOT_WHOLE);
    if ((!none && !isQuantity(text, lot.unit)) || quantity > lot.remaining)
      return setError(t.invalidQuantity);
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(`/stock/${lot.id}/${arriving ? "arrive" : "losses"}`, {
        body: arriving ? { quantity } : { quantity, reason, note: note.trim() || null },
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
      <Field
        label={arriving ? t.arrivedQuantity : t.lostQuantity}
        hint={
          arriving
            ? missing > 0
              ? format(t.missingNow, { quantity: formatQuantity(missing, lot.unit, lang) })
              : undefined
            : `${t.left}: ${formatQuantity(lot.remaining, lot.unit, lang)}`
        }
        type="number"
        min="0"
        max={lot.remaining}
        step={quantityStep(lot.unit)}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {!arriving && (
        <>
          <Select
            label={t.reason}
            value={reason}
            onChange={(e) => setReason(e.target.value as LossReason)}
          >
            {LOSS_REASONS.map((r) => (
              <option key={r} value={r}>
                {t[r]}
              </option>
            ))}
          </Select>
          <Field
            label={t.note}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </>
      )}
      <FormFooter dict={dict} submit={arriving ? t.arrive : t.lose} loading={submitting} />
    </form>
  );
}
