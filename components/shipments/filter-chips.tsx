"use client";

import { formatLocalDay } from "@/lib/dates";
import { X } from "lucide-react";
import type { ShipmentFiltersState } from "@/hooks/use-shipment-filters";
import { format } from "@/lib/i18n/format";
import type { IdFilter, ShipmentFilters } from "@/lib/shipments/filters";
import { BADGE_KEY } from "@/lib/shipments/status";
import type { ShipmentsDict } from "@/lib/shipments/types";

interface Chip {
  key: string;
  text: string;
  without: Partial<ShipmentFilters>;
}

/** What the list is narrowed by, one removable chip per value. */
export function FilterChips({
  dict,
  lang,
  state,
}: {
  dict: ShipmentsDict;
  lang: string;
  state: ShipmentFiltersState;
}) {
  const t = dict.shipments;
  const { filters: f, names } = state;
  if (state.count === 0) return null;

  const people = (key: IdFilter, label: string): Chip[] =>
    f[key].map((id) => ({
      key: id,
      // Undefined while the name is on its way.
      text: `${label}: ${names[id] === null ? t.filterGone : (names[id] ?? "…")}`,
      without: { [key]: f[key].filter((v) => v !== id) },
    }));
  const chips: Chip[] = [
    ...people("flightId", t.flight),
    ...people("travelerId", t.traveler),
    ...f.status.map((s) => ({
      key: s,
      text: `${t.status}: ${dict.status[BADGE_KEY[s]]}`,
      without: { status: f.status.filter((v) => v !== s) },
    })),
    ...f.paymentStatus.map((s) => ({
      key: s,
      text: `${t.payment}: ${dict.payment[s]}`,
      without: { paymentStatus: f.paymentStatus.filter((v) => v !== s) },
    })),
    ...people("assigneeId", t.assignee),
  ];
  if (f.unassigned)
    chips.push({ key: "unassigned", text: t.unassigned, without: { unassigned: false } });
  if (f.departsFrom)
    chips.push({
      key: "from",
      text: format(t.departsFromChip, { date: formatLocalDay(f.departsFrom, lang) }),
      without: { departsFrom: "" },
    });
  if (f.departsTo)
    chips.push({
      key: "to",
      text: format(t.departsToChip, { date: formatLocalDay(f.departsTo, lang) }),
      without: { departsTo: "" },
    });

  return (
    // One line that scrolls: the board below fills the rest of the screen.
    <div className="flex h-8 items-center gap-2">
      <ul
        aria-label={t.activeFilters}
        className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {chips.map((c) => (
          <li
            key={c.key}
            className="flex h-7 shrink-0 items-center gap-1 rounded-full bg-accent-soft ps-3 pe-1 text-sm whitespace-nowrap text-accent-text"
          >
            <bdi>{c.text}</bdi>
            <button
              type="button"
              aria-label={format(t.dropCustomer, { name: c.text })}
              onClick={() => state.change(c.without)}
              className="grid size-5 place-items-center rounded-full hover:bg-black/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              <X aria-hidden className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={state.clear}
        className="shrink-0 rounded text-sm font-medium text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
      >
        {t.clearFilters}
      </button>
    </div>
  );
}
