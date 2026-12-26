"use client";

import { useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { flightLabel, type BagType } from "@/components/travel/leg-editor";
import { formatFlightTime } from "@/components/travel/format";
import { format } from "@/lib/i18n/format";
import { findTicket, type Found } from "./lookup";
import { ActionBar, Choice, Question } from "./shared";
import { withFileMessages } from "./files";
import { authorsOf, SenderQuestion } from "./senders";
import type { Draft, ImportDict, Source, Member, Senders } from "./types";

const KIND_NAMES = {
  checked: /big|large|checked|كبير|büyük/i,
  cabin: /cabin|كابين|kabin/i,
  personal: /backpack|ظهر|sırt/i,
};

/** Everything that only the person can decide. Nothing has a default: each needs an answer. */
export function DecideStep({
  dict,
  lang,
  source,
  found,
  types,
  base,
  members,
  onBack,
  onDone,
}: {
  dict: ImportDict;
  lang: string;
  source: Source;
  found: Found;
  types: BagType[];
  base: string;
  members: Member[];
  onBack: () => void;
  onDone: (draft: Draft) => void;
}) {
  const t = dict.importer;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [senders, setSenders] = useState<Senders>({});
  const authors = authorsOf([
    ...source.messages,
    ...source.files.flatMap((f) => (f.author ? [{ author: f.author }] : [])),
  ]);
  const [busy, setBusy] = useState(false);
  const set = (key: string) => (value: string) => {
    setError(null);
    setAnswers((a) => ({ ...a, [key]: value }));
  };

  const names = [...new Set([source.itinerary?.passenger, source.title].filter((n) => !!n))];
  const allowances = source.itinerary?.allowances ?? [];
  const bagType = (i: number) =>
    answers[`type${i}`] ?? types.find((x) => KIND_NAMES[allowances[i].kind].test(x.name))?.id ?? "";
  const contact = source.contacts[0];
  const ticketPrices = source.amounts.filter((_, i) => answers[`amount${i}`] === "ticket");
  const listed = source.amounts.filter((a) => a.listed);
  const listedSum = listed.reduce((sum, a) => sum + a.amount, 0);

  const required = [
    "traveler",
    ...(contact ? ["phone"] : []),
    ...(source.itinerary ? found.flights.map((_, i) => `flight${i}`) : []),
    ...source.amounts.map((_, i) => `amount${i}`),
    ...allowances.map((_, i) => `ours${i}`),
    "share",
  ];

  async function next() {
    setError(null);
    const open =
      required.filter((key) => !answers[key]).length + authors.filter((a) => !senders[a]).length;
    if (open) return setError(format(t.unanswered, { count: open }));
    if (ticketPrices.length > 1) return setError(t.oneTicketPrice);

    const existing = found.travelers.find((x) => x.id === answers.traveler);
    const price = ticketPrices[0];
    const bags = allowances.flatMap((a, i) => {
      const type = types.find((x) => x.id === bagType(i));
      if (!type) return [];
      return [
        {
          baggageTypeId: type.id,
          name: type.name,
          piecesTotal: String(a.pieces),
          piecesMine: answers[`ours${i}`],
          maxWeightKg: String(a.maxWeightKg),
          emptyWeightKg: type.defaultEmptyWeightKg?.toString() ?? "0",
        },
      ];
    });

    setBusy(true);
    try {
      const flight = found.flights[0].id;
      const ticket = existing && flight ? await findTicket(existing.id, flight) : null;
      const eTicket = source.itinerary?.ticketNumber;
      const shares: Record<string, string> = {
        all: String(price?.amount ?? ""),
        other: answers.shareAmount ?? "",
      };
      const files = source.files.map((f) => ({ ...f, destination: "files" as const }));
      onDone({
        travelerId: existing?.id ?? null,
        travelerName: existing?.name ?? answers.traveler.slice("new:".length),
        phone: answers.phone === "yes" ? contact.phone : "",
        legs: found.flights.map((f, i) => ({ key: `leg${i}`, flight: f, bags: [...bags] })),
        ticketId: ticket?.id ?? null,
        bookingRef: ticket?.bookingRef ?? source.itinerary?.bookingRef ?? "",
        notes: ticket?.notes ?? (eTicket ? format(t.eTicket, { number: eTicket }) : ""),
        currency: price?.currency ?? base,
        cost: price ? String(price.amount) : "",
        share: shares[answers.share] ?? "",
        costs: source.amounts.flatMap((a, i) =>
          answers[`amount${i}`] === "cost"
            ? [{ key: `cost${i}`, label: a.label, amount: String(a.amount), currency: a.currency }]
            : [],
        ),
        senders,
        files,
        messages: withFileMessages(
          source.messages.map((m, i) => ({ ...m, key: `message${i}` })),
          files,
        ),
      });
    } catch {
      setError(dict.errors.UNKNOWN);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.decideHint}</p>

      <Question title={t.travelerQuestion}>
        <Choice
          name="traveler"
          value={answers.traveler}
          onChange={set("traveler")}
          options={[
            ...found.travelers.map((x): [string, ReactNode] => [
              x.id,
              format(t.existing, { name: x.name }),
            ]),
            ...names.map((n): [string, ReactNode] => [`new:${n}`, format(t.newOne, { name: n! })]),
          ]}
        />
        {contact && (
          <>
            <p className="text-sm">
              {format(t.phoneQuestion, { name: contact.name })}{" "}
              <span dir="ltr">{contact.phone}</span>
            </p>
            <Choice
              name="phone"
              value={answers.phone}
              onChange={set("phone")}
              options={[
                ["yes", t.yes],
                ["no", t.no],
              ]}
            />
          </>
        )}
      </Question>

      {!source.itinerary && <Alert>{t.noItinerary}</Alert>}
      {source.itinerary &&
        found.flights.map((f, i) => (
          <Question key={i} title={t.flightQuestion}>
            <p className="text-sm">
              <span dir="ltr">{flightLabel(f, lang)}</span> →{" "}
              {f.arrivesAt && formatFlightTime(f.arrivesAt, lang)} · {f.airlineName}
            </p>
            <p className="text-xs text-muted">{f.id ? t.flightExists : t.flightNew}</p>
            <Choice
              name={`flight${i}`}
              value={answers[`flight${i}`]}
              onChange={set(`flight${i}`)}
              options={[
                ["yes", t.correct],
                ["edit", t.fixLater],
              ]}
            />
          </Question>
        ))}

      {source.amounts.length > 0 && (
        <Question title={t.costsQuestion}>
          {listed.length > 0 && source.statedTotal !== null && listedSum !== source.statedTotal && (
            <Alert>{format(t.totalMismatch, { stated: source.statedTotal, sum: listedSum })}</Alert>
          )}
          <ul className="divide-y divide-line">
            {source.amounts.map((a, i) => (
              <li key={i} className="flex flex-col gap-2 py-3 first:pt-0">
                <p dir="auto" className="text-sm font-medium">
                  {a.line}
                </p>
                <p className="text-xs text-muted">
                  {a.author} · {formatFlightTime(a.sentAt, lang)} ·{" "}
                  {a.listed ? t.inList : a.repeats ? t.repeats : t.elsewhere}
                </p>
                <Choice
                  name={`amount${i}`}
                  value={answers[`amount${i}`]}
                  onChange={set(`amount${i}`)}
                  options={[
                    ["ticket", t.asTicket],
                    ["cost", t.asCost],
                    ["ignore", t.ignore],
                  ]}
                />
              </li>
            ))}
          </ul>
        </Question>
      )}

      <Question title={t.agreementQuestion}>
        <p className="text-sm">{t.shareQuestion}</p>
        <Choice
          name="share"
          value={answers.share}
          onChange={set("share")}
          options={[
            ["all", t.shareAll],
            ["other", t.shareOther],
            ["none", t.shareLater],
          ]}
        />
        {answers.share === "other" && (
          <Field
            label={`${dict.tickets.paidShare} (${ticketPrices[0]?.currency ?? base})`}
            type="number"
            min="0"
            value={answers.shareAmount ?? ""}
            onChange={(e) => set("shareAmount")(e.target.value)}
          />
        )}
        {allowances.map((a, i) => (
          <div key={a.kind} className="grid gap-3 sm:grid-cols-2">
            <Select
              label={format(t.bagType, { pieces: a.pieces, weight: a.maxWeightKg })}
              value={bagType(i)}
              onChange={(e) => set(`type${i}`)(e.target.value)}
            >
              <option value="">{t.leaveOut}</option>
              {types.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </Select>
            <Select
              label={dict.tickets.piecesMine}
              value={answers[`ours${i}`] ?? ""}
              onChange={(e) => set(`ours${i}`)(e.target.value)}
            >
              <option value="">{t.choose}</option>
              {Array.from({ length: a.pieces + 1 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </div>
        ))}
      </Question>

      <SenderQuestion
        dict={dict}
        authors={authors}
        members={members}
        value={senders}
        onChange={(author, userId) => {
          setError(null);
          setSenders((s) => ({ ...s, [author]: userId }));
        }}
      />

      {error && <Alert>{error}</Alert>}
      <ActionBar>
        <Button variant="outline" onClick={onBack}>
          {t.startOver}
        </Button>
        <Button loading={busy} onClick={() => void next()}>
          {t.toPreview}
        </Button>
      </ActionBar>
    </div>
  );
}
