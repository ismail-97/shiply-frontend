"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { RemoteMultiSelect, type Picked } from "@/components/travel/remote-multi-select";
import { canSeeAllShipments } from "@/components/travel/types";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Drawer } from "@/components/ui/drawer";
import type { ShipmentFiltersState } from "@/hooks/use-shipment-filters";
import { useSession } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import { PAYMENT_STATES, type IdFilter } from "@/lib/shipments/filters";
import { flightLine } from "@/lib/shipments/format";
import { BADGE_KEY, STATUSES } from "@/lib/shipments/status";
import type { Assignee, FlightInfo, ShipmentsDict } from "@/lib/shipments/types";

/** The Filters button and the drawer it opens. Every change applies at once. */
export function ShipmentFiltersDrawer({
  dict,
  lang,
  state,
}: {
  dict: ShipmentsDict;
  lang: string;
  state: ShipmentFiltersState;
}) {
  const t = dict.shipments;
  const session = useSession();
  const seesAll = session.status === "authenticated" && canSeeAllShipments(session.session.role);
  const [open, setOpen] = useState(false);
  /** Bumped by "Clear all", which also empties dates that were typed but not applied. */
  const [cleared, setCleared] = useState(0);
  const { filters, count, change } = state;

  /** What every searchable list in the drawer shares. */
  const pick = (key: IdFilter) => ({
    value: filters[key].map((id) => ({
      id,
      label: state.names[id] === null ? t.filterGone : (state.names[id] ?? "…"),
    })),
    searchLabel: dict.table.search,
    emptyLabel: dict.table.noResults,
    removeLabel: (name: string) => format(t.dropCustomer, { name }),
    onChange: (picked: Picked[]) => {
      // Only new picks carry a real name; the others may still show a placeholder.
      state.learn(picked.filter((p) => !filters[key].includes(p.id)));
      change({ [key]: picked.map((p) => p.id) });
    },
  });

  return (
    <>
      <Button
        variant="outline"
        title={t.filters}
        className="relative shrink-0 max-sm:size-10 max-sm:p-0"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal aria-hidden className="size-5 sm:size-4" />
        <span className="max-sm:sr-only">{t.filters}</span>
        {count > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs text-white tabular-nums max-sm:absolute max-sm:-end-1.5 max-sm:-top-1.5">
            {count}
          </span>
        )}
      </Button>
      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title={t.filters}
        closeLabel={dict.table.close}
        className="max-w-md"
        footer={
          <>
            <Button
              variant="outline"
              className="flex-1"
              disabled={count === 0}
              onClick={() => {
                state.clear();
                setCleared((n) => n + 1);
              }}
            >
              {t.clearFilters}
            </Button>
            <Button className="flex-1" onClick={() => setOpen(false)}>
              {t.showResults}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <RemoteMultiSelect<FlightInfo>
            label={t.flight}
            path="/flights?when=all&sort=departs&order=desc"
            placeholder={t.anyFlight}
            toLabel={(f) => flightLine(f, lang)}
            {...pick("flightId")}
          />
          <RemoteMultiSelect<{ id: string; name: string }>
            label={t.traveler}
            path="/travelers?sort=name"
            placeholder={t.anyTraveler}
            toLabel={(p) => p.name}
            {...pick("travelerId")}
          />
          <Checks
            label={t.status}
            options={STATUSES.map((s) => ({ id: s, label: dict.status[BADGE_KEY[s]] }))}
            value={filters.status}
            onChange={(status) => change({ status })}
          />
          <Checks
            label={t.payment}
            options={PAYMENT_STATES.map((s) => ({ id: s, label: dict.payment[s] }))}
            value={filters.paymentStatus}
            onChange={(paymentStatus) => change({ paymentStatus })}
          />
          <div className="flex flex-col gap-2">
            <RemoteMultiSelect<Assignee>
              label={t.assignee}
              path="/shipments/assignee-options?sort=name"
              placeholder={t.anyAssignee}
              toLabel={(a) => a.name}
              {...pick("assigneeId")}
            />
            {/* An editor only ever sees shipments that have an assignee: them. */}
            {seesAll && (
              <Check
                label={t.unassigned}
                checked={filters.unassigned}
                onChange={(unassigned) => change({ unassigned })}
              />
            )}
          </div>
          <DateRange
            key={cleared}
            dict={dict}
            from={filters.departsFrom}
            to={filters.departsTo}
            onChange={(departsFrom, departsTo) => change({ departsFrom, departsTo })}
          />
        </div>
      </Drawer>
    </>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-1 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 accent-accent"
      />
      {label}
    </label>
  );
}

function Checks<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T[];
  onChange: (value: T[]) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-x-4">
        {options.map((o) => (
          <Check
            key={o.id}
            label={o.label}
            checked={value.includes(o.id)}
            onChange={(on) => onChange(on ? [...value, o.id] : value.filter((v) => v !== o.id))}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** Keeps what is typed to itself until it is a range the list can use. */
function DateRange({
  dict,
  from,
  to,
  onChange,
}: {
  dict: ShipmentsDict;
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}) {
  const t = dict.shipments;
  const [draft, setDraft] = useState({ from, to });
  const backwards = Boolean(draft.from && draft.to && draft.from > draft.to);

  function set(next: { from: string; to: string }) {
    setDraft(next);
    if (!next.from || !next.to || next.from <= next.to) onChange(next.from, next.to);
  }

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{t.departureDate}</legend>
      <div className="grid grid-cols-2 items-start gap-3">
        <DateField
          label={t.dateFrom}
          value={draft.from}
          pickLabel={t.calendar}
          onChange={(v) => set({ ...draft, from: v })}
        />
        <DateField
          label={t.dateTo}
          value={draft.to}
          pickLabel={t.calendar}
          error={backwards ? t.datesBackwards : undefined}
          onChange={(v) => set({ ...draft, to: v })}
        />
      </div>
    </fieldset>
  );
}
