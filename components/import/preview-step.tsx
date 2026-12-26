"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { useRef, useState } from "react";
import { RateField, toRate, type RateValue } from "@/components/money/rate-field";
import { CURRENCIES, formatMoney } from "@/components/travel/format";
import { isValidBag, LegEditor, type BagType } from "@/components/travel/leg-editor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DateTimeField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { countryName, useCountries } from "@/hooks/use-countries";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { createAll, newProgress, type Step } from "./create";
import { ActionBar, ChatReview, FilesReview, Question } from "./shared";
import { authorsOf, SenderQuestion } from "./senders";
import type { CostDraft, Draft, FlightDraft, ImportDict, Member } from "./types";

interface ExistingCost {
  id: string;
  label: string;
  amount: number;
  currency: string;
}

function Currency({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {CURRENCIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </Select>
  );
}

/** The last look: everything that will be created, editable. Nothing is saved before "Create". */
export function PreviewStep({
  dict,
  lang,
  initial,
  types,
  base,
  members,
  onBack,
  onBusy,
  onCreated,
}: {
  dict: ImportDict;
  lang: string;
  initial: Draft;
  types: BagType[];
  base: string;
  members: Member[];
  onBack: () => void;
  onBusy: (busy: boolean) => void;
  onCreated: () => void;
}) {
  const t = dict.importer;
  const countries = useCountries();
  const [draft, setDraft] = useState(initial);
  const [rates, setRates] = useState<Record<string, RateValue>>({});
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  // Going back after a failure would forget what already exists, so it is blocked then.
  const [started, setStarted] = useState(false);
  const progress = useRef(newProgress());
  const airlines = useApiResource<Paginated<{ id: string; name: string }>>(
    "/airlines?limit=100&sort=name",
    dict.errors,
  );

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setFlight = (index: number, patch: Partial<FlightDraft>) =>
    setDraft((d) => ({
      ...d,
      legs: d.legs.map((l, i) => (i === index ? { ...l, flight: { ...l.flight, ...patch } } : l)),
    }));
  const setCost = (key: string, patch: Partial<CostDraft>) =>
    setDraft((d) => ({
      ...d,
      costs: d.costs.map((c) => (c.key === key ? { ...c, ...patch } : c)),
    }));

  const foreign = [
    ...new Set(
      [...(draft.cost ? [draft.currency] : []), ...draft.costs.map((c) => c.currency)].filter(
        (c) => c !== base,
      ),
    ),
  ];

  function problem(): string | null {
    if (!draft.travelerName.trim()) return t.needTraveler;
    if (!draft.ticketId) {
      const incomplete = draft.legs.some(({ flight: f }) =>
        [
          f.airlineName,
          f.flightNumber,
          f.originCountry,
          f.originCity,
          f.destinationCountry,
          f.destinationCity,
          f.departsAt,
          f.arrivesAt,
        ].some((v) => !v.trim()),
      );
      if (incomplete) return t.needFlight;
      if (draft.legs.some((l) => !l.bags.every(isValidBag))) return dict.tickets.invalidBags;
    }
    if (draft.share && (!draft.cost || Number(draft.share) > Number(draft.cost))) {
      return dict.errors.INVALID_PAID_SHARE;
    }
    if (draft.costs.some((c) => !c.label.trim() || !(Number(c.amount) > 0))) return t.needCost;
    if (foreign.some((c) => !toRate(rates[`${c}:${base}`]))) return dict.errors.RATE_REQUIRED;
    return null;
  }

  async function create() {
    const found = problem();
    setError(found);
    if (found) return;
    let at: Step = "traveler";
    const onStep = (next: Step) => {
      at = next;
      setStep(next);
    };
    setStarted(true);
    onBusy(true);
    try {
      await createAll(draft, base, rates, progress.current, onStep, dict.files.uploadFailed);
      onCreated();
    } catch (err) {
      const reason =
        err instanceof Error && err.message === dict.files.uploadFailed
          ? err.message
          : errorMessage(err, dict.errors);
      setError(format(t.failed, { step: t.steps[at], reason }));
      setStep(null);
      onBusy(false);
    }
  }

  const text = (
    index: number,
    name: Exclude<keyof FlightDraft, "id">,
    label: string,
    type = "text",
  ) =>
    type === "datetime-local" ? (
      <DateTimeField
        label={label}
        disabled={!!draft.legs[index].flight.id}
        value={draft.legs[index].flight[name]}
        onChange={(v) => setFlight(index, { [name]: v })}
      />
    ) : (
      <Field
        label={label}
        type={type}
        disabled={!!draft.legs[index].flight.id}
        value={draft.legs[index].flight[name]}
        onChange={(e) => setFlight(index, { [name]: e.target.value })}
      />
    );

  const country = (index: number, name: "originCountry" | "destinationCountry") => (
    <Select
      label={dict.master.country}
      disabled={!!draft.legs[index].flight.id}
      value={draft.legs[index].flight[name]}
      onChange={(e) => setFlight(index, { [name]: e.target.value })}
    >
      <option value="">{dict.master.chooseCountry}</option>
      {countries.map((c) => (
        <option key={c.code} value={c.code}>
          {countryName(c, lang)}
        </option>
      ))}
    </Select>
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.previewHint}</p>

      <Question title={dict.tickets.traveler}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={dict.tickets.traveler}
            disabled={!!initial.travelerId}
            value={draft.travelerName}
            onChange={(e) => update({ travelerName: e.target.value })}
          />
          {!initial.travelerId && (
            <Field
              label={t.phone}
              dir="ltr"
              value={draft.phone}
              onChange={(e) => update({ phone: e.target.value })}
            />
          )}
        </div>
      </Question>

      {draft.legs.map((leg, i) => (
        <Question key={leg.key} title={dict.flights.flight}>
          <p className="text-xs text-muted">{leg.flight.id ? t.flightExists : t.flightNew}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t.airline}
              disabled={!!leg.flight.id}
              value={leg.flight.airlineId}
              onChange={(e) => {
                const picked = airlines.data?.items.find((a) => a.id === e.target.value);
                setFlight(i, {
                  airlineId: e.target.value,
                  airlineName: picked?.name ?? leg.flight.airlineName,
                });
              }}
            >
              <option value="">{format(t.newOne, { name: leg.flight.airlineName })}</option>
              {airlines.data?.items.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            {!leg.flight.airlineId && text(i, "airlineName", t.airlineName)}
            {text(i, "flightNumber", t.flightNumber)}
            {text(i, "departsAt", t.departs, "datetime-local")}
            {text(i, "arrivesAt", t.arrives, "datetime-local")}
            {country(i, "originCountry")}
            {text(i, "originCity", t.from)}
            {text(i, "originAirport", t.fromAirport)}
            {country(i, "destinationCountry")}
            {text(i, "destinationCity", t.to)}
            {text(i, "destinationAirport", t.toAirport)}
          </div>
          {!draft.ticketId && (
            <LegEditor
              dict={dict}
              lang={lang}
              title={dict.tickets.baggage}
              hideFlight
              types={types}
              leg={{ key: leg.key, flightId: "", flightLabel: "", bags: leg.bags }}
              onChange={(next) =>
                update({
                  legs: draft.legs.map((l) => (l.key === next.key ? { ...l, bags: next.bags } : l)),
                })
              }
            />
          )}
        </Question>
      ))}

      <Question title={t.ticket}>
        {draft.ticketId && <Alert>{t.ticketExists}</Alert>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={dict.tickets.bookingRef}
            disabled={!!draft.ticketId}
            value={draft.bookingRef}
            onChange={(e) => update({ bookingRef: e.target.value })}
          />
          <Field
            label={dict.master.notes}
            disabled={!!draft.ticketId}
            value={draft.notes}
            onChange={(e) => update({ notes: e.target.value })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label={dict.tickets.cost}
            type="number"
            min="0"
            value={draft.cost}
            onChange={(e) => update({ cost: e.target.value })}
          />
          <Currency
            label={dict.tickets.currency}
            value={draft.currency}
            onChange={(currency) => update({ currency })}
          />
          <Field
            label={dict.tickets.paidShare}
            type="number"
            min="0"
            value={draft.share}
            onChange={(e) => update({ share: e.target.value })}
          />
        </div>
      </Question>

      <Question title={t.otherCosts}>
        {initial.ticketId && <ExistingCosts dict={dict} lang={lang} ticketId={initial.ticketId} />}
        {draft.costs.map((c) => (
          <div key={c.key} className="grid items-end gap-3 sm:grid-cols-[1fr_8rem_7rem_auto]">
            <Field
              label={t.costLabel}
              dir="auto"
              value={c.label}
              onChange={(e) => setCost(c.key, { label: e.target.value })}
            />
            <Field
              label={t.amount}
              type="number"
              min="0"
              value={c.amount}
              onChange={(e) => setCost(c.key, { amount: e.target.value })}
            />
            <Currency
              label={dict.tickets.currency}
              value={c.currency}
              onChange={(currency) => setCost(c.key, { currency })}
            />
            <RemoveButton
              words={dict.master}
              name={c.label}
              label={`${dict.master.remove}: ${c.label}`}
              onConfirm={() => update({ costs: draft.costs.filter((x) => x.key !== c.key) })}
            />
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            update({
              costs: [
                ...draft.costs,
                { key: crypto.randomUUID(), label: "", amount: "", currency: base },
              ],
            })
          }
        >
          {t.addCost}
        </Button>
        {foreign.map((c) => (
          <RateField
            key={c}
            dict={dict}
            pairKey={`${c}:${base}`}
            from={c}
            to={base}
            value={rates[`${c}:${base}`]}
            setRates={setRates}
          />
        ))}
      </Question>

      <FilesReview dict={dict} files={draft.files} onChange={(files) => update({ files })} />
      <SenderQuestion
        dict={dict}
        authors={authorsOf(draft.messages)}
        members={members}
        value={draft.senders}
        onChange={(author, userId) => update({ senders: { ...draft.senders, [author]: userId } })}
      />
      <ChatReview
        names={Object.fromEntries(
          Object.entries(draft.senders).map(([author, id]) => [
            author,
            members.find((m) => m.userId === id)?.fullName,
          ]),
        )}
        dict={dict}
        messages={draft.messages}
        files={draft.files}
        onChange={(messages) => update({ messages })}
      />

      {error && <Alert>{error}</Alert>}
      <ActionBar>
        {step && (
          <span aria-live="polite" className="text-sm text-muted">
            {t.steps[step]}…
          </span>
        )}
        <Button variant="outline" disabled={started} onClick={onBack}>
          {t.back}
        </Button>
        <Button loading={!!step} onClick={() => void create()}>
          {t.create}
        </Button>
      </ActionBar>
    </div>
  );
}

/** Shown when adding to a ticket, so the same cost is not entered twice. */
function ExistingCosts({
  dict,
  lang,
  ticketId,
}: {
  dict: ImportDict;
  lang: string;
  ticketId: string;
}) {
  const { data, error } = useApiResource<Paginated<ExistingCost>>(
    `/tickets/${ticketId}/costs?limit=50`,
    dict.errors,
  );
  if (error) return <Alert>{error}</Alert>;
  return data?.items.map((c) => (
    <p key={c.id} className="text-sm text-muted">
      {dict.importer.alreadyThere} <span dir="auto">{c.label}</span> ·{" "}
      {formatMoney(c.amount, c.currency, lang)}
    </p>
  ));
}
