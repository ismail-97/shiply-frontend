"use client";

import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authedApi } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import type { Rate } from "@/lib/money/types";

export interface RateValue {
  from: string;
  to: string;
  value: string;
}

/** The request body for a rate the person filled in, or null while it is empty. */
export const toRate = (rate: RateValue | undefined) =>
  rate && Number(rate.value) > 0
    ? { from: rate.from, to: rate.to, rate: Number(rate.value) }
    : null;

/** One rate to confirm, prefilled with the one last used for the same pair. */
export function RateField({
  dict,
  pairKey,
  from,
  to,
  value,
  setRates,
}: {
  dict: Pick<Dictionary, "money">;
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
