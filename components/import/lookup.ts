import { authedApi } from "@/lib/auth/session";
import type { Flight, Ticket } from "@/components/travel/types";
import type { Paginated } from "@/lib/pagination";
import type { FlightDraft, Source } from "./types";

export interface Named {
  id: string;
  name: string;
}

export interface Found {
  travelers: Named[];
  /** One per leg of the itinerary, or a single blank one when none was read. */
  flights: FlightDraft[];
}

const plain = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const get = <T>(path: string) => authedApi<Paginated<T>>(path).then((r) => r.items);
const term = (value: string) => encodeURIComponent(value.slice(0, 100));

export const blankFlight = (): FlightDraft => ({
  id: null,
  airlineId: "",
  airlineName: "",
  flightNumber: "",
  originCountry: "",
  originCity: "",
  originAirport: "",
  destinationCountry: "",
  destinationCity: "",
  destinationAirport: "",
  departsAt: "",
  arrivesAt: "",
});

/** What already exists, so the person is asked before anything is duplicated. */
export async function lookUp(source: Source, names: string[]): Promise<Found> {
  const travelers = new Map<string, Named>();
  for (const name of names) {
    for (const t of await get<Named>(`/travelers?limit=5&q=${term(name)}`)) {
      travelers.set(t.id, t);
    }
  }

  const airlines = await get<Named>("/airlines?limit=100");
  const flights: FlightDraft[] = [];
  for (const leg of source.itinerary?.legs ?? []) {
    const same = await get<Flight>(`/flights?limit=20&q=${term(leg.flightNumber)}`);
    const found = same.find(
      (f) =>
        f.flightNumber === leg.flightNumber &&
        f.departsAt.slice(0, 10) === leg.departsAt?.slice(0, 10),
    );
    if (found) {
      flights.push({
        ...blankFlight(),
        ...found,
        originAirport: found.originAirport ?? "",
        destinationAirport: found.destinationAirport ?? "",
        airlineId: found.airline.id,
        airlineName: found.airline.name,
      });
      continue;
    }
    const airline = airlines.find((a) => plain(a.name) === plain(leg.airlineName));
    flights.push({
      ...leg,
      id: null,
      airlineId: airline?.id ?? "",
      airlineName: airline?.name ?? leg.airlineName,
      originCountry: leg.originCountry ?? "",
      originAirport: leg.originAirport ?? "",
      destinationCountry: leg.destinationCountry ?? "",
      destinationAirport: leg.destinationAirport ?? "",
      departsAt: leg.departsAt ?? "",
      arrivesAt: leg.arrivesAt ?? "",
    });
  }
  return {
    travelers: [...travelers.values()],
    flights: flights.length ? flights : [blankFlight()],
  };
}

export async function findTicket(travelerId: string, flightId: string): Promise<Ticket | null> {
  const query = `travelerId=${travelerId}&flightId=${flightId}&archived=active&limit=1`;
  return (await get<Ticket>(`/tickets?${query}`))[0] ?? null;
}
