import { ArrowRight, Package, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { formatFlightTime, formatKg } from "@/components/travel/format";
import { flightTiming, loadRatio, relativeLabel, type Timing } from "@/lib/dashboard/timing";
import type { DashboardDict, DashboardFlight } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

/** The closer the flight, the louder the row. Full class names so Tailwind can see them. */
const TONE: Record<Timing["kind"], { card: string; bar: string; badge: string }> = {
  today: {
    card: "border-pay-unpaid-bd bg-pay-unpaid-bg/60",
    bar: "bg-danger",
    badge: "bg-danger text-white",
  },
  tomorrow: {
    card: "border-pay-partial-bd bg-pay-partial-bg/60",
    bar: "bg-st-onway",
    badge: "bg-pay-partial-bg text-pay-partial-fg ring-1 ring-pay-partial-bd",
  },
  later: {
    card: "border-line bg-background",
    bar: "bg-accent",
    badge: "bg-accent-soft text-accent-text",
  },
  departed: {
    card: "border-line bg-surface",
    bar: "bg-st-drafted",
    badge: "bg-st-drafted-bg text-st-drafted-fg",
  },
  past: {
    card: "border-line bg-background",
    bar: "bg-st-drafted",
    badge: "bg-st-drafted-bg text-st-drafted-fg",
  },
};

/** A flight in two thin lines: what and when, then how full it is. */
export function FlightRow({
  flight,
  now,
  lang,
  dict,
}: {
  flight: DashboardFlight;
  now: Date;
  lang: string;
  dict: DashboardDict["dashboard"];
}) {
  const timing = flightTiming(flight.departsAt, now);
  const tone = TONE[timing.kind];
  const label =
    timing.kind === "today"
      ? `${dict.today} · ${relativeLabel(timing, lang)}`
      : timing.kind === "departed"
        ? dict.departed
        : relativeLabel(timing, lang);
  const ratio = loadRatio(flight.loadKg, flight.capacityKg);

  return (
    <Link
      href={`/${lang}/flights/${flight.id}`}
      className={cn(
        "relative flex min-w-0 flex-col gap-1 overflow-hidden rounded-xl border py-2.5 pe-3 ps-4 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-accent",
        tone.card,
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-0 start-0 w-1", tone.bar)} />

      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <span dir="ltr" className="shrink-0 font-semibold">
            {flight.flightNumber}
          </span>
          <span className="truncate">{flight.originCity}</span>
          <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted rtl:rotate-180" />
          <span className="truncate">{flight.destinationCity}</span>
        </p>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
            tone.badge,
          )}
        >
          {timing.kind === "today" && (
            <span
              aria-hidden
              className="size-1.5 rounded-full bg-white motion-safe:animate-pulse"
            />
          )}
          {label}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>{formatFlightTime(flight.departsAt, lang)}</span>
        <span className="flex items-center gap-1" title={dict.travelers}>
          <Users aria-hidden className="size-3.5" />
          <span className="sr-only">{dict.travelers}</span>
          <span className="tabular-nums">{flight.travelers}</span>
        </span>
        <span className="flex items-center gap-1" title={dict.shipments}>
          <Package aria-hidden className="size-3.5" />
          <span className="sr-only">{dict.shipments}</span>
          <span className="tabular-nums">{flight.shipments}</span>
        </span>
        {ratio !== null && (
          <span className="ms-auto flex items-center gap-2">
            <span
              role="progressbar"
              aria-label={dict.load}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(ratio * 100))}
              className="h-1.5 w-20 overflow-hidden rounded-full bg-black/8"
            >
              <span
                className={cn(
                  "block h-full rounded-full",
                  ratio > 1 ? "bg-danger" : ratio >= 0.85 ? "bg-st-onway" : "bg-accent",
                )}
                style={{ width: `${Math.min(100, ratio * 100)}%` }}
              />
            </span>
            <span className={cn("tabular-nums", ratio > 1 && "font-semibold text-danger")}>
              {formatKg(flight.loadKg, lang)} / {formatKg(flight.capacityKg, lang)}
            </span>
            {ratio > 1 && (
              <TriangleAlert aria-label={dict.overCapacity} className="size-3.5 text-danger" />
            )}
          </span>
        )}
      </div>
    </Link>
  );
}
