"use client";

import { toast } from "sonner";
import { z } from "zod";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { countryName, useCountries } from "@/hooks/use-countries";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { RemoteSelect } from "./remote-select";
import type { Flight, TravelDict } from "./types";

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
  departsAt: z.string().min(16, "required"),
  arrivesAt: z.string().min(16, "required"),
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
  onDone: () => void;
}) {
  const t = dict.flights;
  const countries = useCountries();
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
    departsAt: flight?.departsAt ?? "",
    arrivesAt: flight?.arrivesAt ?? "",
    notes: flight?.notes ?? "",
  });
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    const { airlineId, flightNumber, departsAt, arrivesAt } = data;
    const body = {
      airlineId,
      flightNumber,
      departsAt,
      arrivesAt,
      originCountry: data.originCountry,
      originCity: data.originCity,
      originAirport: data.originAirport || null,
      destinationCountry: data.destinationCountry,
      destinationCity: data.destinationCity,
      destinationAirport: data.destinationAirport || null,
      notes: data.notes || null,
    };
    if (flight) await authedApi(`/flights/${flight.id}`, { method: "PATCH", body });
    else await authedApi("/flights", { body });
    toast.success(dict.master.saved);
    onDone();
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
    <fieldset className="flex flex-col gap-3 rounded-lg border border-line p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <Select
        label={dict.master.country}
        value={form.values[`${side}Country`]}
        onChange={(e) => form.setValue(`${side}Country`, e.target.value)}
        error={errors[`${side}Country`]}
      >
        <option value="">{dict.master.chooseCountry}</option>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {countryName(c, lang)}
          </option>
        ))}
      </Select>
      {field(`${side}City`, dict.master.city)}
      {field(`${side}Airport`, t.airport)}
    </fieldset>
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
        {field("flightNumber", t.number)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {place("origin", t.from)}
        {place("destination", t.to)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("departsAt", t.departs, "datetime-local")}
        {field("arrivesAt", t.arrives, "datetime-local")}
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
