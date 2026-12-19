/** Flight times are airport wall-clock time: format them without shifting into the viewer's zone. */
export const formatFlightTime = (value: string, lang: string) =>
  new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}Z`));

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
