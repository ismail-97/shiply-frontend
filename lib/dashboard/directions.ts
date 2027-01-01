import type { DashboardFlight } from "./types";

/** One way between two countries. */
export interface Direction {
  key: string;
  from: string;
  to: string;
}

/** Cities stand in for the countries a backend from before this screen does not send. */
export function directionOf(f: DashboardFlight): Direction {
  const from = f.originCountry ?? f.originCity;
  const to = f.destinationCountry ?? f.destinationCity;
  return { key: `${from}>${to}`, from, to };
}

/** Every direction flown, always in the same order, with a route's two ways next to each other. */
export function directionsOf(flights: DashboardFlight[]): Direction[] {
  const route = ({ from, to }: Direction) => [from, to].sort().join();
  return [...new Map(flights.map(directionOf).map((d) => [d.key, d])).values()].sort(
    (a, b) => route(a).localeCompare(route(b)) || a.key.localeCompare(b.key),
  );
}
