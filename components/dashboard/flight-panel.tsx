import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import type { DashboardDict, DashboardFlight } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { Block } from "./block";
import { FlightRow } from "./flight-row";

/** Rows shown before the person asks for more. */
const SHOWN = 3;

/** One half of the flights area: a few thin rows, and an arrow that grows the list. */
export function FlightPanel({
  title,
  aside,
  flights,
  empty,
  now,
  lang,
  dict,
}: {
  title: string;
  aside?: ReactNode;
  flights: DashboardFlight[];
  empty: string;
  now: Date;
  lang: string;
  dict: DashboardDict["dashboard"];
}) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const hidden = flights.length - SHOWN;
  const shown = open ? flights : flights.slice(0, SHOWN);

  return (
    <Block title={title} aside={aside}>
      {flights.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <>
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
        </>
      )}
    </Block>
  );
}
