import { minorFactor } from "@/components/travel/format";
import { toRate, type RateValue } from "@/components/money/rate-field";
import { authedApi } from "@/lib/auth/session";
import { sectionFiles } from "./files";
import { importChat, uploadKept } from "./shared";
import type { Draft } from "./types";

/** What has been made so far, so that trying again never makes it twice. */
export interface Progress {
  travelerId?: string;
  airlines: Record<string, string>;
  flights: Record<string, string>;
  ticketId?: string;
  costUpdated?: boolean;
  costs: string[];
  files: string[];
  /** The chat files already uploaded, by file name. */
  chatFiles: Record<string, string>;
  chat?: boolean;
}

export const newProgress = (): Progress => ({
  airlines: {},
  flights: {},
  costs: [],
  files: [],
  chatFiles: {},
});

export type Step = "traveler" | "flight" | "ticket" | "costs" | "files" | "chat";

export async function createAll(
  draft: Draft,
  base: string,
  rates: Record<string, RateValue>,
  done: Progress,
  onStep: (step: Step) => void,
  uploadFailed: string,
): Promise<string> {
  const rate = (currency: string) =>
    currency === base ? null : toRate(rates[`${currency}:${base}`]);
  const minor = (value: string, currency: string) =>
    Math.round(Number(value) * minorFactor(currency));

  onStep("traveler");
  done.travelerId ??=
    draft.travelerId ??
    (
      await authedApi<{ id: string }>("/travelers", {
        body: {
          name: draft.travelerName.trim(),
          ...(draft.phone.trim() && { phones: [{ number: draft.phone.trim() }] }),
        },
      })
    ).id;

  onStep("flight");
  for (const { key, flight } of draft.legs) {
    if (done.flights[key] || flight.id) {
      done.flights[key] ??= flight.id!;
      continue;
    }
    const name = flight.airlineName.trim();
    const airlineId =
      flight.airlineId ||
      (done.airlines[name] ??= (
        await authedApi<{ id: string }>("/airlines", { body: { name } })
      ).id);
    const { id } = await authedApi<{ id: string }>("/flights", {
      body: {
        airlineId,
        flightNumber: flight.flightNumber,
        originCountry: flight.originCountry,
        originCity: flight.originCity,
        originAirport: flight.originAirport || null,
        destinationCountry: flight.destinationCountry,
        destinationCity: flight.destinationCity,
        destinationAirport: flight.destinationAirport || null,
        departsAt: flight.departsAt,
        arrivesAt: flight.arrivesAt,
      },
    });
    done.flights[key] = id;
  }

  onStep("ticket");
  const money =
    draft.cost === ""
      ? {}
      : {
          costAmount: minor(draft.cost, draft.currency),
          costCurrency: draft.currency,
          paidShareAmount: draft.share === "" ? null : minor(draft.share, draft.currency),
          costRate: rate(draft.currency),
        };
  if (draft.ticketId) {
    done.ticketId = draft.ticketId;
    if (draft.cost !== "" && !done.costUpdated) {
      await authedApi(`/tickets/${draft.ticketId}`, { method: "PATCH", body: money });
      done.costUpdated = true;
    }
  }
  done.ticketId ??= (
    await authedApi<{ id: string }>("/tickets", {
      body: {
        travelerId: done.travelerId,
        bookingRef: draft.bookingRef.trim() || null,
        notes: draft.notes.trim() || null,
        ...money,
        legs: draft.legs.map(({ key, bags }) => ({
          flightId: done.flights[key],
          baggage: bags.map((b) => ({
            baggageTypeId: b.baggageTypeId,
            piecesTotal: Number(b.piecesTotal),
            piecesMine: Number(b.piecesMine),
            maxWeightKg: Number(b.maxWeightKg),
            emptyWeightKg: Number(b.emptyWeightKg),
          })),
        })),
      },
    })
  ).id;
  const ticketId = done.ticketId;

  onStep("costs");
  for (const cost of draft.costs.filter((c) => !done.costs.includes(c.key))) {
    await authedApi(`/tickets/${ticketId}/costs`, {
      body: {
        label: cost.label.trim(),
        amount: minor(cost.amount, cost.currency),
        currency: cost.currency,
        rate: rate(cost.currency),
      },
    });
    done.costs.push(cost.key);
  }

  onStep("files");
  await uploadKept(
    "ticket",
    ticketId,
    sectionFiles(draft.messages, draft.files),
    done.files,
    uploadFailed,
  );

  onStep("chat");
  if (!done.chat) {
    const chat = { targetType: "ticket", targetId: ticketId } as const;
    await importChat(chat, draft, done.chatFiles, uploadFailed);
    done.chat = true;
  }
  return ticketId;
}
