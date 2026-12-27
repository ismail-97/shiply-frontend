/**
 * Every date on screen is written the same way: day, short month name, year ("29 Dec 2026",
 * "29 ديسمبر 2026"). Intl alone would put the month first in English.
 */
export function dateText(date: Date, lang: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).formatToParts(date);
  const part = (type: "day" | "month" | "year") => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")} ${part("month")} ${part("year")}`;
}

/**
 * Keeps a piece of text in one block whatever surrounds it. Without it the day number of an Arabic
 * date joins the flight number or city before it, away from its month.
 */
export const isolate = (text: string) => `\u2068${text}\u2069`;

/** A calendar day or an airport's wall-clock time, never shifted into the viewer's zone. */
const wallClock = (value: string) =>
  new Date(value.length === 10 ? `${value}T00:00:00Z` : `${value}Z`);

const timeText = (date: Date, lang: string, timeZone?: string) =>
  new Intl.DateTimeFormat(lang, { timeStyle: "short", timeZone }).format(date);

const both = (date: Date, lang: string, timeZone?: string) =>
  isolate(
    `${dateText(date, lang, timeZone)}${lang === "ar" ? "،" : ","} ${timeText(date, lang, timeZone)}`,
  );

/** `2026-12-29`, or the day of `2026-12-29T14:30`. */
export const formatLocalDay = (value: string, lang: string) =>
  isolate(dateText(wallClock(value), lang, "UTC"));

/** `2026-12-29T14:30`, as the clock there showed it. */
export const formatLocalTime = (value: string, lang: string) => both(wallClock(value), lang, "UTC");

/** The time alone of `2026-12-29T14:30`. */
export const formatLocalClock = (value: string, lang: string) =>
  timeText(wallClock(value), lang, "UTC");

/** A moment (ISO with a zone), in the viewer's own time. */
export const formatWhen = (iso: string, lang: string) => both(new Date(iso), lang);
export const formatDay = (iso: string, lang: string) => isolate(dateText(new Date(iso), lang));
export const formatTime = (iso: string, lang: string) => timeText(new Date(iso), lang);
