import type { Assignee, BackendStatus, FlightInfo, PaymentState } from "./types";
import { STATUSES } from "./status";

export const PAYMENT_STATES: readonly PaymentState[] = ["unpaid", "partial", "paid"];

/** The most values the API takes for one filter. */
const MAX_VALUES = 50;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export interface ShipmentFilters {
  flightId: string[];
  travelerId: string[];
  assigneeId: string[];
  status: BackendStatus[];
  paymentStatus: PaymentState[];
  /** Also those assigned to nobody. */
  unassigned: boolean;
  /** Flight departure days, `yyyy-mm-dd` or "". */
  departsFrom: string;
  departsTo: string;
}

export type IdFilter = "flightId" | "travelerId" | "assigneeId";
export const ID_FILTERS: readonly IdFilter[] = ["flightId", "travelerId", "assigneeId"];

/** Names for filtered ids, from `GET /shipments/filter-labels`. */
export interface FilterLabels {
  flights: FlightInfo[];
  travelers: { id: string; name: string }[];
  assignees: Assignee[];
}

export const NO_FILTERS: ShipmentFilters = {
  flightId: [],
  travelerId: [],
  assigneeId: [],
  status: [],
  paymentStatus: [],
  unassigned: false,
  departsFrom: "",
  departsTo: "",
};

const LISTS = ["flightId", "travelerId", "assigneeId", "status", "paymentStatus"] as const;
const KEYS = Object.keys(NO_FILTERS) as (keyof ShipmentFilters)[];

function readDay(value: string | null): string {
  if (!value || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return "";
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value) ? value : "";
}

/** Reads filters from the page's address. Whatever the API would refuse is ignored. */
export function readFilters(params: Pick<URLSearchParams, "get">): ShipmentFilters {
  const values = (key: string) => [...new Set((params.get(key) ?? "").split(",").filter(Boolean))];
  const ids = (key: IdFilter) =>
    values(key)
      .filter((v) => UUID.test(v))
      .slice(0, MAX_VALUES);
  const status = values("status");
  const payment = values("paymentStatus");
  const departsFrom = readDay(params.get("departsFrom"));
  const departsTo = readDay(params.get("departsTo"));
  const backwards = departsFrom && departsTo && departsFrom > departsTo;
  return {
    flightId: ids("flightId"),
    travelerId: ids("travelerId"),
    assigneeId: ids("assigneeId"),
    status: STATUSES.filter((s) => status.includes(s)),
    paymentStatus: PAYMENT_STATES.filter((s) => payment.includes(s)),
    unassigned: params.get("unassigned") === "true",
    departsFrom: backwards ? "" : departsFrom,
    departsTo: backwards ? "" : departsTo,
  };
}

/** The same names in the page's address and in the API's query string. Unset filters are left out. */
export function filterParams(filters: ShipmentFilters): Record<string, string> {
  const params: Record<string, string> = {};
  for (const key of LISTS) if (filters[key].length) params[key] = filters[key].join(",");
  if (filters.unassigned) params.unassigned = "true";
  if (filters.departsFrom) params.departsFrom = filters.departsFrom;
  if (filters.departsTo) params.departsTo = filters.departsTo;
  return params;
}

/** Replaces the filters in a query string and keeps everything else in it. */
export function withFilters(search: string, filters: ShipmentFilters): string {
  const params = new URLSearchParams(search);
  for (const key of KEYS) params.delete(key);
  for (const [key, value] of Object.entries(filterParams(filters))) params.set(key, value);
  // Commas and ids need no escaping, which keeps a shared link readable.
  return params.toString().replaceAll("%2C", ",");
}

/** One per chosen value, as the chips show them. */
export const countFilters = (f: ShipmentFilters) =>
  LISTS.reduce((n, key) => n + f[key].length, 0) +
  [f.unassigned, f.departsFrom, f.departsTo].filter(Boolean).length;
