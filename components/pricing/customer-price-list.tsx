"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { MasterDict } from "@/components/master/types";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { Paginated } from "@/lib/pagination";
import type { PriceList } from "./types";

/** Which price list a customer is charged from. Saves as soon as it is picked. */
export function CustomerPriceList({
  dict,
  customerId,
}: {
  dict: MasterDict & Pick<Dictionary, "pricing">;
  customerId: string;
}) {
  const [lists, setLists] = useState<PriceList[]>([]);
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      authedApi<Paginated<PriceList>>("/price-lists?sort=name&limit=100"),
      authedApi<{ priceListId: string | null }>(`/price-lists/customers/${customerId}`),
    ])
      .then(([page, current]) => {
        setLists(page.items);
        setValue(current.priceListId ?? "");
      })
      .catch((err: unknown) => toast.error(errorMessage(err, dict.errors)));
  }, [customerId, dict.errors]);

  async function choose(priceListId: string) {
    const previous = value;
    setValue(priceListId);
    try {
      await authedApi(`/price-lists/customers/${customerId}`, {
        method: "PUT",
        body: { priceListId: priceListId || null },
      });
      toast.success(dict.master.saved);
    } catch (err) {
      setValue(previous);
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <select
      aria-label={dict.pricing.customerList}
      disabled={value === null}
      value={value ?? ""}
      onChange={(e) => void choose(e.target.value)}
      className="h-9 w-full rounded-lg border border-line bg-background px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
    >
      <option value="">{dict.pricing.defaultOnly}</option>
      {lists.map((l) => (
        <option key={l.id} value={l.id}>
          {l.name} · {l.currency}
        </option>
      ))}
    </select>
  );
}
