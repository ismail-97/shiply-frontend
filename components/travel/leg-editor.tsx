"use client";

import { flightLine } from "@/lib/shipments/format";
import { RemoveButton } from "@/components/ui/remove-button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { CreateButton } from "@/components/ui/create-button";
import { FlightForm } from "./flight-form";
import { formatKg } from "./format";
import { RemoteSelect } from "./remote-select";
import type { Flight, Leg, TravelDict } from "./types";

export interface BagRow {
  baggageTypeId: string;
  name: string;
  piecesTotal: string;
  piecesMine: string;
  maxWeightKg: string;
  emptyWeightKg: string;
}

export interface LegRow {
  key: string;
  id?: string;
  flightId: string;
  flightLabel: string;
  bags: BagRow[];
}

export interface BagType {
  id: string;
  name: string;
  defaultMaxWeightKg: number | null;
  defaultEmptyWeightKg: number | null;
}

type FlightSummary = Pick<
  Leg["flight"],
  "flightNumber" | "originCity" | "destinationCity" | "departsAt"
>;

export const flightLabel = (f: FlightSummary, lang: string) => flightLine(f, lang);

export const emptyLeg = (): LegRow => ({
  key: crypto.randomUUID(),
  flightId: "",
  flightLabel: "",
  bags: [],
});

export const toLegRows = (legs: Leg[], lang: string): LegRow[] =>
  legs.map((l) => ({
    key: l.id,
    id: l.id,
    flightId: l.flight.id,
    flightLabel: flightLabel(l.flight, lang),
    bags: l.baggage.map((b) => ({
      baggageTypeId: b.baggageTypeId,
      name: b.name,
      piecesTotal: String(b.piecesTotal),
      piecesMine: String(b.piecesMine),
      maxWeightKg: String(b.maxWeightKg),
      emptyWeightKg: String(b.emptyWeightKg),
    })),
  }));

export const isValidBag = (b: BagRow) => {
  const [total, mine, max, empty] = [
    b.piecesTotal,
    b.piecesMine,
    b.maxWeightKg,
    b.emptyWeightKg,
  ].map((v) => (v.trim() === "" ? NaN : Number(v)));
  return (
    Number.isInteger(total) &&
    Number.isInteger(mine) &&
    total >= 1 &&
    mine >= 0 &&
    mine <= total &&
    max > 0 &&
    empty >= 0 &&
    empty < max
  );
};

const capacityOf = (bags: BagRow[]) =>
  bags
    .filter(isValidBag)
    .reduce(
      (kg, b) => kg + Number(b.piecesMine) * (Number(b.maxWeightKg) - Number(b.emptyWeightKg)),
      0,
    );

export function LegEditor({
  dict,
  lang,
  title,
  leg,
  types,
  onChange,
  hideFlight,
}: {
  dict: TravelDict;
  lang: string;
  title: string;
  leg: LegRow;
  types: BagType[];
  onChange: (leg: LegRow) => void;
  /** When the flight is chosen elsewhere on the screen. */
  hideFlight?: boolean;
}) {
  const t = dict.tickets;
  const unused = types.filter((x) => !leg.bags.some((b) => b.baggageTypeId === x.id));

  const setBag = (index: number, patch: Partial<BagRow>) =>
    onChange({ ...leg, bags: leg.bags.map((b, i) => (i === index ? { ...b, ...patch } : b)) });

  const addBag = (typeId: string) => {
    const type = types.find((x) => x.id === typeId);
    if (!type) return;
    const bag: BagRow = {
      baggageTypeId: type.id,
      name: type.name,
      piecesTotal: "1",
      piecesMine: "1",
      maxWeightKg: type.defaultMaxWeightKg?.toString() ?? "",
      emptyWeightKg: type.defaultEmptyWeightKg?.toString() ?? "",
    };
    onChange({ ...leg, bags: [...leg.bags, bag] });
  };

  const number = (index: number, name: keyof BagRow, label: string, step: string) => (
    <Field
      label={label}
      type="number"
      min="0"
      step={step}
      value={leg.bags[index][name]}
      onChange={(e) => setBag(index, { [name]: e.target.value })}
    />
  );

  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border border-line p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {!hideFlight && (
        <RemoteSelect<Flight>
          label={dict.flights.flight}
          path="/flights?sort=departs&order=desc"
          value={leg.flightId}
          selectedLabel={leg.flightLabel}
          searchLabel={dict.table.search}
          emptyLabel={dict.table.noResults}
          placeholder={t.chooseFlight}
          toLabel={(f) => flightLabel(f, lang)}
          onChange={(flightId, label) => onChange({ ...leg, flightId, flightLabel: label })}
          action={
            <CreateButton label={dict.flights.new} wide>
              {(close) => (
                <FlightForm
                  dict={dict}
                  lang={lang}
                  flight={null}
                  onDone={(f) => {
                    onChange({ ...leg, flightId: f.id, flightLabel: flightLabel(f, lang) });
                    close();
                  }}
                />
              )}
            </CreateButton>
          }
        />
      )}

      {leg.bags.map((bag, i) => (
        <div key={bag.baggageTypeId} className="rounded-lg border border-line p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{bag.name}</span>
            <RemoveButton
              words={dict.master}
              name={bag.name}
              label={`${dict.master.remove}: ${bag.name}`}
              onConfirm={() => onChange({ ...leg, bags: leg.bags.filter((_, n) => n !== i) })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {number(i, "piecesTotal", t.piecesTotal, "1")}
            {number(i, "piecesMine", t.piecesMine, "1")}
            {number(i, "maxWeightKg", t.maxWeight, "0.01")}
            {number(i, "emptyWeightKg", t.emptyWeight, "0.01")}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {unused.length > 0 ? (
          <Select
            aria-label={t.addBag}
            className="h-9 w-auto"
            value=""
            onChange={(e) => addBag(e.target.value)}
          >
            <option value="">{t.addBag}</option>
            {unused.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Select>
        ) : (
          <span />
        )}
        <span className="text-sm text-muted">
          {dict.flights.capacity}: {formatKg(capacityOf(leg.bags), lang)}
        </span>
      </div>
    </fieldset>
  );
}
