"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { addDays } from "./dates";
import { FlightNumberField } from "./flight-number-field";
import { PlaceFieldset } from "./place-fieldset";
import { RemoteSelect } from "./remote-select";
import type { Flight, FlightTemplate, TravelDict } from "./types";

const airport = z
  .string()
  .trim()
  .regex(/^([A-Za-z]{3})?$/, "airport");

const schema = z.object({
  airlineId: z.string().min(1, "required"),
  airlineName: z.string(),
  flightNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9 -]{1,10}$/, "flightNumber"),
  originCountry: z.string().min(2, "country"),
  originCity: z.string().trim().min(1, "required").max(100),
  originAirport: airport,
  destinationCountry: z.string().min(2, "country"),
  destinationCity: z.string().trim().min(1, "required").max(100),
  destinationAirport: airport,
  departsDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "required"),
  departsTime: z.string().regex(/^\d{2}:\d{2}$/, "required"),
  arrivesDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "required"),
  arrivesTime: z.string().regex(/^\d{2}:\d{2}$/, "required"),
  notes: z.string().trim().max(2000),
});

export function FlightForm({
  dict,
  lang,
  flight,
  onDone,
}: {
  dict: TravelDict;
  lang: string;
  flight: Flight | null;
  onDone: (saved: Flight) => void;
}) {
  const t = dict.flights;
  const form = useZodForm(schema, {
    airlineId: flight?.airline.id ?? "",
    airlineName: flight?.airline.name ?? "",
    flightNumber: flight?.flightNumber ?? "",
    originCountry: flight?.originCountry ?? "",
    originCity: flight?.originCity ?? "",
    originAirport: flight?.originAirport ?? "",
    destinationCountry: flight?.destinationCountry ?? "",
    destinationCity: flight?.destinationCity ?? "",
    destinationAirport: flight?.destinationAirport ?? "",
    departsDate: flight?.departsAt.slice(0, 10) ?? "",
    departsTime: flight?.departsAt.slice(11, 16) ?? "",
    arrivesDate: flight?.arrivesAt.slice(0, 10) ?? "",
    arrivesTime: flight?.arrivesAt.slice(11, 16) ?? "",
    notes: flight?.notes ?? "",
  });
  const errors = translateFieldErrors(form.errors, dict.validation);
  // After a saved flight number is picked, the arrival date follows the departure date by this many
  // days, until someone sets the arrival date themselves.
  const [follow, setFollow] = useState<number | null>(null);

  function pick(tpl: FlightTemplate) {
    const set = form.setValue;
    set("flightNumber", tpl.flightNumber);
    set("airlineId", tpl.airline.id);
    set("airlineName", tpl.airline.name);
    set("originCountry", tpl.originCountry);
    set("originCity", tpl.originCity);
    set("originAirport", tpl.originAirport ?? "");
    set("destinationCountry", tpl.destinationCountry);
    set("destinationCity", tpl.destinationCity);
    set("destinationAirport", tpl.destinationAirport ?? "");
    set("departsTime", tpl.departsTime);
    set("arrivesTime", tpl.arrivesTime);
    // The dates differ from flight to flight, so they are left to the person.
    set(
      "arrivesDate",
      form.values.departsDate ? addDays(form.values.departsDate, tpl.arrivalDayOffset) : "",
    );
    setFollow(tpl.arrivalDayOffset);
  }

  function changeDeparture(date: string) {
    form.setValue("departsDate", date);
    if (follow !== null && date) form.setValue("arrivesDate", addDays(date, follow));
  }

  const submit = form.handleSubmit(async (data) => {
    const body = {
      airlineId: data.airlineId,
      flightNumber: data.flightNumber,
      departsAt: `${data.departsDate}T${data.departsTime}`,
      arrivesAt: `${data.arrivesDate}T${data.arrivesTime}`,
      originCountry: data.originCountry,
      originCity: data.originCity,
      originAirport: data.originAirport || null,
      destinationCountry: data.destinationCountry,
      destinationCity: data.destinationCity,
      destinationAirport: data.destinationAirport || null,
      notes: data.notes || null,
    };
    const saved = flight
      ? await authedApi<Flight>(`/flights/${flight.id}`, { method: "PATCH", body })
      : await authedApi<Flight>("/flights", { body });
    toast.success(dict.master.saved);
    onDone(saved);
  }, dict.errors);

  const field = (name: keyof typeof form.values, label: string, type = "text") => (
    <Field
      label={label}
      type={type}
      value={form.values[name]}
      onChange={(e) => form.setValue(name, e.target.value)}
      error={errors[name]}
    />
  );

  const place = (side: "origin" | "destination", title: string) => (
    <PlaceFieldset
      dict={dict}
      lang={lang}
      side={side}
      title={title}
      values={form.values}
      errors={errors}
      onChange={form.setValue}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {form.formError && <Alert>{form.formError}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <RemoteSelect<{ id: string; name: string }>
            label={t.airline}
            path="/airlines?sort=name"
            value={form.values.airlineId}
            selectedLabel={form.values.airlineName}
            searchLabel={dict.table.search}
            emptyLabel={dict.table.noResults}
            placeholder={t.chooseAirline}
            toLabel={(a) => a.name}
            onChange={(id, name) => {
              form.setValue("airlineId", id);
              form.setValue("airlineName", name);
            }}
          />
          {errors.airlineId && <p className="text-xs text-danger">{errors.airlineId}</p>}
        </div>
        {flight ? (
          field("flightNumber", t.number)
        ) : (
          <FlightNumberField
            label={t.number}
            hint={t.numberHint}
            value={form.values.flightNumber}
            error={errors.flightNumber}
            onChange={(v) => form.setValue("flightNumber", v)}
            onPick={pick}
          />
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {place("origin", t.from)}
        {place("destination", t.to)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <DateField
          label={t.departDate}
          value={form.values.departsDate}
          onChange={changeDeparture}
          error={errors.departsDate}
        />
        {field("departsTime", t.departTime, "time")}
        <DateField
          label={t.arriveDate}
          value={form.values.arrivesDate}
          onChange={(v) => {
            setFollow(null);
            form.setValue("arrivesDate", v);
          }}
          error={errors.arrivesDate}
        />
        {field("arrivesTime", t.arriveTime, "time")}
      </div>
      <p className="text-xs text-muted">{t.localTimeHint}</p>
      {field("notes", dict.master.notes)}
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {flight ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
