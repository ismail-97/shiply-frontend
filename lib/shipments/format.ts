import { formatLocalDay, formatLocalTime, isolate } from "@/lib/dates";
import type { FlightInfo, LegOption, Shipment } from "./types";

export {
  formatDay,
  formatLocalClock as formatFlightClock,
  formatTime,
  formatWhen,
} from "@/lib/dates";

/** Each part is isolated, so an Arabic screen does not mix the route with the date after it. */
export const flightLine = (
  f: Pick<FlightInfo, "flightNumber" | "originCity" | "destinationCity" | "departsAt">,
  lang: string,
) =>
  [
    isolate(f.flightNumber),
    isolate(`${f.originCity} → ${f.destinationCity}`),
    formatLocalTime(f.departsAt, lang),
  ].join(" · ");

const isolated = (parts: string[]) => parts.map(isolate).join(" - ");

/** How a flight to load is named in dropdowns: whose it is, and when. */
export const legLabel = (l: LegOption, lang: string) =>
  isolated([l.travelerName, formatLocalDay(l.flight.departsAt, lang)]);

/** How a shipment is named in headings: flight day, traveler, customer; Arabic reads in reverse. */
export function shipmentTitle(s: Shipment, lang: string) {
  const parts = [formatLocalDay(s.leg.flight.departsAt, lang), s.leg.travelerName, s.customer.name];
  if (lang === "ar") parts.reverse();
  // Each part is isolated, so two Arabic names do not swap places on a left-to-right screen.
  return isolated(parts);
}
