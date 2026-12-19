import { formatFlightTime } from "@/components/travel/format";
import type { FlightInfo } from "./types";

export const flightLine = (f: FlightInfo, lang: string) =>
  [
    f.flightNumber,
    `${f.originCity} → ${f.destinationCity}`,
    formatFlightTime(f.departsAt, lang),
  ].join(" · ");

export const formatWhen = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
