/** Flight times are airport wall-clock time. */
export { formatLocalTime as formatFlightTime } from "@/lib/dates";

export const formatKg = (kg: number, lang: string) =>
  new Intl.NumberFormat(lang, { style: "unit", unit: "kilogram" }).format(kg);

/** Currencies differ in minor units (EGP 2, KWD 3), so ask Intl instead of assuming 100. */
export const minorFactor = (currency: string) =>
  10 **
  (new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
    .maximumFractionDigits ?? 2);

export const formatMoney = (minor: number, currency: string, lang: string) =>
  new Intl.NumberFormat(lang, { style: "currency", currency }).format(
    minor / minorFactor(currency),
  );

/** Mirrors the backend list. */
export const CURRENCIES = ["EGP", "TRY", "USD", "EUR", "GBP", "SAR", "AED", "KWD", "QAR"];
