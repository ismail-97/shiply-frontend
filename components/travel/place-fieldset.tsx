"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { countryName, useCountries } from "@/hooks/use-countries";
import type { TravelDict } from "./types";

type Side = "origin" | "destination";

/** Country, city and optional airport of one end of a flight. */
export function PlaceFieldset({
  dict,
  lang,
  side,
  title,
  values,
  errors,
  onChange,
}: {
  dict: TravelDict;
  lang: string;
  side: Side;
  title: string;
  values: Record<string, string>;
  errors: Record<string, string | undefined>;
  onChange: (name: string, value: string) => void;
}) {
  const countries = useCountries();
  const country = `${side}Country`;
  const city = `${side}City`;
  const airport = `${side}Airport`;
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border border-line p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <Select
        label={dict.master.country}
        value={values[country]}
        onChange={(e) => onChange(country, e.target.value)}
        error={errors[country]}
      >
        <option value="">{dict.master.chooseCountry}</option>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {countryName(c, lang)}
          </option>
        ))}
      </Select>
      <Field
        label={dict.master.city}
        value={values[city]}
        onChange={(e) => onChange(city, e.target.value)}
        error={errors[city]}
      />
      <Field
        label={dict.flights.airport}
        value={values[airport]}
        onChange={(e) => onChange(airport, e.target.value)}
        error={errors[airport]}
      />
    </fieldset>
  );
}
