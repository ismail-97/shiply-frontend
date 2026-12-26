"use client";

import { toast } from "sonner";
import { z } from "zod";
import { translateFieldErrors } from "@/components/auth/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useZodForm } from "@/hooks/use-zod-form";
import { authedApi } from "@/lib/auth/session";
import { PlaceFieldset } from "./place-fieldset";
import { RemoteSelect } from "./remote-select";
import type { FlightTemplate, TravelDict } from "./types";

const airport = z
  .string()
  .trim()
  .regex(/^([A-Za-z]{3})?$/, "airport");
const time = z.string().regex(/^\d{2}:\d{2}$/, "required");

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
  departsTime: time,
  arrivesTime: time,
  arrivalDayOffset: z.enum(["0", "1", "2"]),
});

/** A saved flight number with its usual airline, route and times of day. */
export function FlightTemplateForm({
  dict,
  lang,
  template,
  onDone,
}: {
  dict: TravelDict;
  lang: string;
  template: FlightTemplate | null;
  onDone: () => void;
}) {
  const t = dict.flights;
  const form = useZodForm(schema, {
    airlineId: template?.airline.id ?? "",
    airlineName: template?.airline.name ?? "",
    flightNumber: template?.flightNumber ?? "",
    originCountry: template?.originCountry ?? "",
    originCity: template?.originCity ?? "",
    originAirport: template?.originAirport ?? "",
    destinationCountry: template?.destinationCountry ?? "",
    destinationCity: template?.destinationCity ?? "",
    destinationAirport: template?.destinationAirport ?? "",
    departsTime: template?.departsTime ?? "",
    arrivesTime: template?.arrivesTime ?? "",
    arrivalDayOffset: String(template?.arrivalDayOffset ?? 0),
  });
  const errors = translateFieldErrors(form.errors, dict.validation);

  const submit = form.handleSubmit(async (data) => {
    const body = {
      airlineId: data.airlineId,
      flightNumber: data.flightNumber,
      originCountry: data.originCountry,
      originCity: data.originCity,
      originAirport: data.originAirport || null,
      destinationCountry: data.destinationCountry,
      destinationCity: data.destinationCity,
      destinationAirport: data.destinationAirport || null,
      departsTime: data.departsTime,
      arrivesTime: data.arrivesTime,
      arrivalDayOffset: Number(data.arrivalDayOffset),
    };
    if (template) await authedApi(`/flight-templates/${template.id}`, { method: "PATCH", body });
    else await authedApi("/flight-templates", { body });
    toast.success(dict.master.saved);
    onDone();
  }, dict.errors);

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
        <Field
          label={t.number}
          value={form.values.flightNumber}
          onChange={(e) => form.setValue("flightNumber", e.target.value)}
          error={errors.flightNumber}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {place("origin", t.from)}
        {place("destination", t.to)}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          label={t.departTime}
          type="time"
          value={form.values.departsTime}
          onChange={(e) => form.setValue("departsTime", e.target.value)}
          error={errors.departsTime}
        />
        <Field
          label={t.arriveTime}
          type="time"
          value={form.values.arrivesTime}
          onChange={(e) => form.setValue("arrivesTime", e.target.value)}
          error={errors.arrivesTime}
        />
        <Select
          label={t.arrivalDay}
          value={form.values.arrivalDayOffset}
          onChange={(e) => form.setValue("arrivalDayOffset", e.target.value)}
        >
          <option value="0">{t.sameDay}</option>
          <option value="1">{t.nextDay}</option>
          <option value="2">{t.twoDays}</option>
        </Select>
      </div>
      <p className="text-xs text-muted">{t.localTimeHint}</p>
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={form.submitting}>
          {template ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
