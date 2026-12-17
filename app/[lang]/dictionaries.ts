import "server-only";
import type { Locale } from "@/lib/i18n/config";
import type en from "./dictionaries/en.json";

/** `en.json` is the source of truth: a locale missing a key (or adding a stray one) fails type-checking. */
export type Dictionary = typeof en;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  ar: () => import("./dictionaries/ar.json").then((m) => m.default),
  tr: () => import("./dictionaries/tr.json").then((m) => m.default),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
