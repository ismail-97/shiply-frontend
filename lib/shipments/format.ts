import { formatFlightTime } from "@/components/travel/format";
import type { FlightInfo, LegOption, Shipment } from "./types";

export const flightLine = (f: FlightInfo, lang: string) =>
  [
    f.flightNumber,
    `${f.originCity} → ${f.destinationCity}`,
    formatFlightTime(f.departsAt, lang),
  ].join(" · ");

export const formatFlightClock = (value: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { timeStyle: "short", timeZone: "UTC" }).format(
    new Date(`${value}Z`),
  );

const isolated = (parts: string[]) => parts.map((p) => `\u2068${p}\u2069`).join(" - ");

/** "13 Dec 2026", in the screen's language. */
function dayOf(value: string, lang: string) {
  // en-GB puts the day first.
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}Z`));
}

/** How a flight to load is named in dropdowns: whose it is, and when. */
export const legLabel = (l: LegOption, lang: string) =>
  isolated([l.travelerName, dayOf(l.flight.departsAt, lang)]);

/** How a shipment is named in headings: flight day, traveler, customer; Arabic reads in reverse. */
export function shipmentTitle(s: Shipment, lang: string) {
  const parts = [dayOf(s.leg.flight.departsAt, lang), s.leg.travelerName, s.customer.name];
  if (lang === "ar") parts.reverse();
  // Each part is isolated, so two Arabic names do not swap places on a left-to-right screen.
  return isolated(parts);
}

export const formatWhen = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export const formatDay = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { dateStyle: "medium" }).format(new Date(iso));

export const formatTime = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { timeStyle: "short" }).format(new Date(iso));
