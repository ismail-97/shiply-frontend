"use client";

import { useEffect, useState } from "react";
import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";

export interface Country {
  code: string;
  nameEn: string;
  nameAr: string;
  nameTr: string;
  defaultCurrency: string | null;
}

// Reference data that never changes while the app is open: fetched once, in pages of 100.
let cache: Promise<Country[]> | null = null;

function loadAll(): Promise<Country[]> {
  cache ??= (async () => {
    const all: Country[] = [];
    for (let page = 1; ; page++) {
      const res = await authedApi<Paginated<Country>>(
        `/countries?page=${page}&limit=100&sort=name`,
      );
      all.push(...res.items);
      if (!res.meta.hasMore) return all;
    }
  })().catch((err: unknown) => {
    cache = null; // let the next mount retry
    throw err;
  });
  return cache;
}

export const countryName = (c: Country, lang: string) =>
  lang === "ar" ? c.nameAr : lang === "tr" ? c.nameTr : c.nameEn;

export function useCountries(): Country[] {
  const [countries, setCountries] = useState<Country[]>([]);
  useEffect(() => {
    let live = true;
    loadAll()
      .then((all) => live && setCountries(all))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return countries;
}
