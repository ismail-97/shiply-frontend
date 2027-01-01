import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { MasterDict } from "@/components/master/types";

export type TravelDict = MasterDict &
  Pick<Dictionary, "flights" | "tickets" | "travelers" | "files" | "money" | "chat">;

export interface Flight {
  id: string;
  airline: { id: string; name: string; iataCode: string | null };
  flightNumber: string;
  originCountry: string;
  originCity: string;
  originAirport: string | null;
  destinationCountry: string;
  destinationCity: string;
  destinationAirport: string | null;
  /** Airport wall-clock times, `YYYY-MM-DDTHH:mm`. */
  departsAt: string;
  arrivesAt: string;
  notes: string | null;
  travelers: number;
  piecesTotal: number;
  piecesMine: number;
  capacityKg: number;
  loadKg: number;
  archivedAt: string | null;
}

export interface Baggage {
  id: string;
  baggageTypeId: string;
  name: string;
  piecesTotal: number;
  piecesMine: number;
  maxWeightKg: number;
  emptyWeightKg: number;
}

export interface Leg {
  id: string;
  flight: {
    id: string;
    airlineName: string;
    flightNumber: string;
    originCity: string;
    destinationCity: string;
    departsAt: string;
    arrivesAt: string;
    archived: boolean;
  };
  capacityKg: number;
  loadKg: number;
  baggage: Baggage[];
}

export interface Ticket {
  id: string;
  traveler: { id: string; name: string };
  bookingRef: string | null;
  notes: string | null;
  /** Who wrote `notes`, when known. */
  notesBy: string | null;
  /** Absent for roles that may not see money. */
  costAmount?: number | null;
  costCurrency?: string | null;
  paidShareAmount?: number | null;
  costRate?: { from: string; to: string; rate: number } | null;
  legs: Leg[];
  archivedAt: string | null;
}

/** Bringing in a chat or files from another app is for owners only. */
export const canImport = (role: string) => role === "owner";

/** Roles that see and edit ticket money (the backend enforces it). */
export const canSeeMoney = (role: string) => role === "owner" || role === "admin";

/** Everyone else sees only the shipments they are assigned to. */
export const canSeeAllShipments = (role: string) => role === "owner" || role === "admin";

/** A saved flight number that fills in a new flight's form. Times are times of day (`HH:mm`). */
export interface FlightTemplate {
  id: string;
  airline: { id: string; name: string; iataCode: string | null };
  flightNumber: string;
  originCountry: string;
  originCity: string;
  originAirport: string | null;
  destinationCountry: string;
  destinationCity: string;
  destinationAirport: string | null;
  departsTime: string;
  arrivesTime: string;
  /** Days after departure that it lands: 1 when it crosses midnight. */
  arrivalDayOffset: number;
  archivedAt: string | null;
}
