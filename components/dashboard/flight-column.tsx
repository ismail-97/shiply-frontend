import { ArrowRight, ChevronDown, Plane } from "lucide-react";
import { useId, useState } from "react";
import { countryName, useCountries } from "@/hooks/use-countries";
import type { Direction } from "@/lib/dashboard/directions";
import type { DashboardDict, DashboardFlight } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { FlightRow } from "./flight-row";

/** Rows shown before the person asks for more. */
const SHOWN = 3;

/** The flights of one direction: a few thin rows, and an arrow that grows the list. */
export function FlightColumn({
  direction,
  flights,
  now,
  lang,
  dict,
}: {
  direction: Direction;
  flights: DashboardFlight[];
  now: Date;
  lang: string;
  dict: DashboardDict["dashboard"];
}) {
  const [open, setOpen] = useState(false);
  const headingId = useId();
  const listId = useId();
  const countries = useCountries();
  const nameOf = (code: string) => {
    const found = countries.find((c) => c.code === code);
    return found ? countryName(found, lang) : code;
  };
  const hidden = flights.length - SHOWN;
  const shown = open ? flights : flights.slice(0, SHOWN);

  return (
    <div role="group" aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      <h3
        id={headingId}
        className="flex min-w-0 items-center gap-2 rounded-lg bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-text"
      >
        <Plane aria-hidden className="size-4 shrink-0" />
        <span className="truncate">{nameOf(direction.from)}</span>
        <ArrowRight role="img" aria-label="→" className="size-4 shrink-0 rtl:rotate-180" />
        <span className="truncate">{nameOf(direction.to)}</span>
      </h3>
      {flights.length === 0 && (
        <p className="px-3 py-2 text-sm text-muted">{dict.directionEmpty}</p>
      )}
      <ul id={listId} className="flex flex-col gap-2">
        {shown.map((flight) => (
          <li key={flight.id} className="min-w-0">
            <FlightRow flight={flight} now={now} lang={lang} dict={dict} />
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((v) => !v)}
          className="flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-medium text-accent-text transition-colors hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
        >
          {open ? dict.showLess : `${dict.showMore} (${hidden})`}
          <ChevronDown
            aria-hidden
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}
