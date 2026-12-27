"use client";

import { formatLocalDay } from "@/lib/dates";
import { useState } from "react";
import { formatMoney } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useApiResource } from "@/hooks/use-api-resource";
import { countryName, useCountries } from "@/hooks/use-countries";
import type { Paginated } from "@/lib/pagination";
import type { PriceItem, PriceList, PriceVersion, PricingDict } from "./types";
import { VersionForm } from "./version-form";

/** A list's versions, newest first. Saved prices are never edited, only superseded. */
export function PriceListDetail({
  dict,
  lang,
  list,
  onChanged,
}: {
  dict: PricingDict;
  lang: string;
  list: PriceList;
  onChanged: () => void;
}) {
  const t = dict.pricing;
  const countries = useCountries();
  const [adding, setAdding] = useState(false);
  const [version, setVersion] = useState(0);
  const { data, error } = useApiResource<Paginated<PriceVersion>>(
    `/price-lists/${list.id}/versions`,
    dict.errors,
    version,
  );

  const country = (code: string) => {
    const found = countries.find((c) => c.code === code);
    return found ? countryName(found, lang) : code;
  };
  const route = (i: PriceItem) =>
    i.originCountry
      ? `${country(i.originCountry)} → ${country(i.destinationCountry!)}`
      : t.anyRoute;

  return (
    <div className="flex flex-col gap-4 text-sm">
      {error && <Alert>{error}</Alert>}
      {!list.archivedAt && (
        <Button size="sm" className="self-start" onClick={() => setAdding(true)}>
          {t.newPrices}
        </Button>
      )}
      {data?.items.length === 0 && <p className="text-muted">{t.none}</p>}
      {data?.items.map((v) => (
        <section key={v.id} className="rounded-xl border border-line p-3">
          <h3 className="mb-1 font-semibold">
            {t.effectiveFrom} {formatLocalDay(v.effectiveFrom, lang)}
            {v.id === list.current?.id && (
              <span className="ms-2 text-xs font-medium text-accent">{t.inForce}</span>
            )}
          </h3>
          <ul className="divide-y divide-line">
            {v.items.map((i, index) => (
              <li key={index} className="flex justify-between gap-3 py-1.5">
                <span>
                  {i.categoryName ?? t.anyCategory}
                  <span className="block text-xs text-muted">{route(i)}</span>
                </span>
                <span className="shrink-0">
                  {formatMoney(i.amount, list.currency, lang)}{" "}
                  {i.unit === "unit" ? dict.money.perUnit : dict.money.perKg}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Dialog open={adding} onOpenChange={setAdding}>
        {adding && (
          <DialogContent
            title={t.newPrices}
            description={t.versionHint}
            className="max-h-[90vh] max-w-2xl overflow-y-auto"
          >
            <VersionForm
              dict={dict}
              lang={lang}
              list={list}
              from={list.current ?? data?.items[0] ?? null}
              onDone={() => {
                setAdding(false);
                setVersion((n) => n + 1);
                onChanged();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
