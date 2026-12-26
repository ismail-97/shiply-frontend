import type { Dictionary } from "@/app/[lang]/dictionaries";
import type { BagRow } from "@/components/travel/leg-editor";
import type { TravelDict } from "@/components/travel/types";
import type { ShipmentsDict } from "@/lib/shipments/types";

export type ImportDict = TravelDict & Pick<Dictionary, "importer">;

/** What the backend read from the export. */
export interface Source {
  title: string;
  messages: { author: string; sentAt: string; body: string }[];
  files: {
    name: string;
    contentType: string;
    size: number;
    /** The chat's sender of the file and when it was sent, where the chat names it. */
    author: string | null;
    sentAt: string | null;
    data: string;
  }[];
  skipped: string[];
  contacts: { name: string; phone: string }[];
  amounts: {
    amount: number;
    currency: string;
    label: string;
    line: string;
    author: string;
    sentAt: string;
    listed: boolean;
    ticketPrice: boolean;
    repeats: boolean;
  }[];
  statedTotal: number | null;
  shipment: {
    pieces: number | null;
    weightKg: number | null;
    statedTotal: { amount: number; currency: string } | null;
    charges: {
      amount: number;
      currency: string;
      line: string;
      author: string;
      sentAt: string;
      pieces: number | null;
      weightKg: number | null;
    }[];
  };
  itinerary: {
    passenger: string | null;
    bookingRef: string | null;
    ticketNumber: string | null;
    legs: (Omit<FlightDraft, "id" | "airlineId" | "airlineName" | NullableField> & {
      airlineName: string;
    } & Record<NullableField, string | null>)[];
    allowances: { kind: "checked" | "cabin" | "personal"; pieces: number; maxWeightKg: number }[];
  } | null;
}

type NullableField =
  | "originCountry"
  | "originAirport"
  | "destinationCountry"
  | "destinationAirport"
  | "departsAt"
  | "arrivesAt";

export interface FlightDraft {
  /** Set when the flight is already in the company's records. */
  id: string | null;
  /** Empty when the airline has to be created. */
  airlineId: string;
  airlineName: string;
  flightNumber: string;
  originCountry: string;
  originCity: string;
  originAirport: string;
  destinationCountry: string;
  destinationCity: string;
  destinationAirport: string;
  departsAt: string;
  arrivesAt: string;
}

export interface CostDraft {
  key: string;
  label: string;
  amount: string;
  currency: string;
}

export interface Draft {
  travelerId: string | null;
  travelerName: string;
  phone: string;
  legs: { key: string; flight: FlightDraft; bags: BagRow[] }[];
  /** Set when this traveler already has a ticket on the flight: it is added to, not recreated. */
  ticketId: string | null;
  bookingRef: string;
  notes: string;
  currency: string;
  cost: string;
  share: string;
  costs: CostDraft[];
  files: FileDraft[];
  messages: MessageDraft[];
  senders: Senders;
}

/** Where a file goes: the record's files, the team conversation, or nowhere. */
export type Destination = "files" | "chat" | "skip";
export type FileDraft = Source["files"][number] & { destination: Destination };
export type MessageDraft = Source["messages"][number] & {
  key: string;
  /** The key of the earlier message this one answers. */
  replyToKey?: string;
  /** Set on the message that a file makes: the name of the file. */
  file?: string;
};

export type SharedDict = Pick<Dictionary, "importer" | "files" | "master">;
export type GoodsDict = ShipmentsDict & Pick<Dictionary, "importer">;

/** Someone on the team who can be named as the sender of a message. */
export interface Member {
  userId: string;
  fullName: string;
  email: string;
  role: string;
}

/** A sender's name in the chat to the user they are, or NOBODY. */
export type Senders = Record<string, string>;
