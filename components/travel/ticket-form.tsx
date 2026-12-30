"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RateField, toRate, type RateValue } from "@/components/money/rate-field";
import { TravelerForm } from "@/components/master/traveler-form";
import { canEditMasterData } from "@/components/master/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { CreateButton } from "@/components/ui/create-button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { Paginated } from "@/lib/pagination";
import { CURRENCIES, minorFactor } from "./format";
import {
  emptyLeg,
  isValidBag,
  LegEditor,
  toLegRows,
  type BagType,
  type LegRow,
} from "./leg-editor";
import { RemoteSelect } from "./remote-select";
import { canSeeMoney, type Ticket, type TravelDict } from "./types";

export function TicketForm({
  dict,
  lang,
  ticket,
  onDone,
}: {
  dict: TravelDict;
  lang: string;
  ticket: Ticket | null;
  onDone: (saved: Ticket) => void;
}) {
  const t = dict.tickets;
  const session = useSession();
  const canCreate = session.status === "authenticated" && canEditMasterData(session.session.role);
  const money = session.status === "authenticated" && canSeeMoney(session.session.role);

  const [traveler, setTraveler] = useState({
    id: ticket?.traveler.id ?? "",
    name: ticket?.traveler.name ?? "",
  });
  const [bookingRef, setBookingRef] = useState(ticket?.bookingRef ?? "");
  const [notes, setNotes] = useState(ticket?.notes ?? "");
  const [currency, setCurrency] = useState(ticket?.costCurrency ?? "EGP");
  const [cost, setCost] = useState(
    ticket?.costAmount != null
      ? String(ticket.costAmount / minorFactor(ticket.costCurrency ?? "EGP"))
      : "",
  );
  const [share, setShare] = useState(
    ticket?.paidShareAmount != null
      ? String(ticket.paidShareAmount / minorFactor(ticket.costCurrency ?? "EGP"))
      : "",
  );
  const { data: settings } = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const base = settings?.baseCurrency;
  const [rates, setRates] = useState<Record<string, RateValue>>(() => {
    const saved = ticket?.costRate;
    if (!saved || !ticket.costCurrency) return {};
    const other = saved.from === ticket.costCurrency ? saved.to : saved.from;
    const value = { from: saved.from, to: saved.to, value: String(saved.rate) };
    return { [`${ticket.costCurrency}:${other}`]: value };
  });
  // A cost in another currency needs a confirmed rate to the company's.
  const foreign = money && cost !== "" && base !== undefined && currency !== base;
  const pair = `${currency}:${base}`;
  const [legs, setLegs] = useState(() => (ticket ? toLegRows(ticket.legs, lang) : [emptyLeg()]));
  // A return added in this form follows the first flight's baggage until its own is edited.
  const [mirror, setMirror] = useState(false);
  const [types, setTypes] = useState<BagType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    authedApi<Paginated<BagType>>("/baggage-types?sort=name&limit=100")
      .then((res) => setTypes(res.items))
      .catch((err: unknown) => setError(errorMessage(err, dict.errors)));
  }, [dict.errors]);

  const copyBags = (bags: LegRow["bags"]) => bags.map((b) => ({ ...b }));

  function changeLeg(next: LegRow, index: number) {
    // Only a change to the bags themselves ends the following, not a change of flight.
    if (index === 1 && next.bags !== legs[1].bags) setMirror(false);
    setLegs((all) =>
      all.map((l, i) => {
        if (l.key === next.key) return next;
        return i === 1 && index === 0 && mirror ? { ...l, bags: copyBags(next.bags) } : l;
      }),
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!traveler.id || legs.some((l) => !l.flightId)) return setError(t.incomplete);
    if (legs.some((l) => !l.bags.every(isValidBag))) return setError(t.invalidBags);
    if (money && share !== "" && (cost === "" || Number(share) > Number(cost)))
      return setError(dict.errors.INVALID_PAID_SHARE);
    const rate = foreign ? toRate(rates[pair]) : null;
    if (foreign && !rate) return setError(dict.errors.RATE_REQUIRED);

    const body = {
      travelerId: traveler.id,
      bookingRef: bookingRef.trim() || null,
      notes: notes.trim() || null,
      // Sending money without the right is refused, so editors leave it out entirely.
      ...(money && {
        costAmount: cost === "" ? null : Math.round(Number(cost) * minorFactor(currency)),
        costCurrency: cost === "" ? null : currency,
        paidShareAmount: share === "" ? null : Math.round(Number(share) * minorFactor(currency)),
        costRate: rate,
      }),
      legs: legs.map((l) => ({
        ...(l.id && { id: l.id }),
        flightId: l.flightId,
        baggage: l.bags.map((b) => ({
          baggageTypeId: b.baggageTypeId,
          piecesTotal: Number(b.piecesTotal),
          piecesMine: Number(b.piecesMine),
          maxWeightKg: Number(b.maxWeightKg),
          emptyWeightKg: Number(b.emptyWeightKg),
        })),
      })),
    };

    setSubmitting(true);
    try {
      const saved = ticket
        ? await authedApi<Ticket>(`/tickets/${ticket.id}`, { method: "PATCH", body })
        : await authedApi<Ticket>("/tickets", { body });
      toast.success(dict.master.saved);
      onDone(saved);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        <RemoteSelect<{ id: string; name: string }>
          label={t.traveler}
          path="/travelers?sort=name"
          value={traveler.id}
          selectedLabel={traveler.name}
          searchLabel={dict.table.search}
          emptyLabel={dict.table.noResults}
          placeholder={t.chooseTraveler}
          toLabel={(x) => x.name}
          onChange={(id, name) => setTraveler({ id, name })}
          action={
            canCreate && (
              <CreateButton label={dict.travelers.new}>
                {(close) => (
                  <TravelerForm
                    dict={dict}
                    traveler={null}
                    onDone={({ id, name }) => {
                      setTraveler({ id, name });
                      close();
                    }}
                  />
                )}
              </CreateButton>
            )
          }
        />
        <Field
          label={t.bookingRef}
          value={bookingRef}
          onChange={(e) => setBookingRef(e.target.value)}
        />
      </div>

      {legs.map((leg, i) => (
        <LegEditor
          key={leg.key}
          dict={dict}
          lang={lang}
          title={legs.length === 1 ? t.oneWay : i === 0 ? t.outbound : t.returnLeg}
          leg={leg}
          types={types}
          onChange={(next) => changeLeg(next, i)}
        />
      ))}
      {legs.length === 1 ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          // The return usually carries the same bags, so they start as a copy of the first flight's.
          onClick={() => {
            setLegs((all) => [...all, { ...emptyLeg(), bags: copyBags(all[0].bags) }]);
            setMirror(true);
          }}
        >
          {t.addReturn}
        </Button>
      ) : (
        <RemoveButton
          words={dict.master}
          label={t.removeReturn}
          className="self-end"
          onConfirm={() => {
            setLegs((all) => [all[0]]);
            setMirror(false);
          }}
        />
      )}

      {money && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field
            label={t.cost}
            type="number"
            min="0"
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
          <Select label={t.currency} value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Field
            label={t.paidShare}
            type="number"
            min="0"
            max={cost || undefined}
            step="0.01"
            value={share}
            onChange={(e) => setShare(e.target.value)}
          />
        </div>
      )}
      {foreign && (
        <RateField
          key={pair}
          dict={dict}
          pairKey={pair}
          from={currency}
          to={base}
          value={rates[pair]}
          setRates={setRates}
        />
      )}
      <Field label={dict.master.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />

      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {ticket ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
