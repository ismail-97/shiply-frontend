import type { ReactNode } from "react";
import { directionOf, type Direction } from "@/lib/dashboard/directions";
import type { DashboardDict, DashboardFlight } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { Block } from "./block";
import { FlightColumn } from "./flight-column";

/** One half of the flights area, with a column for each direction. */
export function FlightPanel({
  title,
  aside,
  flights,
  directions,
  empty,
  now,
  lang,
  dict,
}: {
  title: string;
  aside?: ReactNode;
  flights: DashboardFlight[];
  /** Those of both halves, so a direction keeps its place in each. */
  directions: Direction[];
  empty: string;
  now: Date;
  lang: string;
  dict: DashboardDict["dashboard"];
}) {
  return (
    <Block title={title} aside={aside}>
      {flights.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <div className={cn("grid items-start gap-6", directions.length > 1 && "lg:grid-cols-2")}>
          {directions.map((direction) => (
            <FlightColumn
              key={direction.key}
              direction={direction}
              flights={flights.filter((f) => directionOf(f).key === direction.key)}
              now={now}
              lang={lang}
              dict={dict}
            />
          ))}
        </div>
      )}
    </Block>
  );
}
