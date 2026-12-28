"use client";

import type { Dictionary } from "@/app/[lang]/dictionaries";
import { CURRENCIES } from "@/components/travel/format";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";

/** An amount of one piece and its currency. */
export function AmountField({
  dict,
  label,
  amount,
  currency,
  onAmount,
  onCurrency,
}: {
  dict: Pick<Dictionary, "money">;
  label: string;
  amount: string;
  currency: string;
  onAmount: (amount: string) => void;
  onCurrency: (currency: string) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_6rem] items-end gap-2">
      <Field
        label={label}
        type="number"
        min="0"
        step="any"
        value={amount}
        onChange={(e) => onAmount(e.target.value)}
      />
      <Select
        aria-label={`${dict.money.currency}: ${label}`}
        value={currency}
        onChange={(e) => onCurrency(e.target.value)}
      >
        {CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
    </div>
  );
}
