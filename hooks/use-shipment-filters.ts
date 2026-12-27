"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { authedApi, useSession } from "@/lib/auth/session";
import {
  ID_FILTERS,
  NO_FILTERS,
  countFilters,
  filterParams,
  readFilters,
  withFilters,
  type FilterLabels,
  type ShipmentFilters,
} from "@/lib/shipments/filters";
import { flightLine } from "@/lib/shipments/format";

/**
 * The shipment filters, kept in the page's address so a refresh, a shared link and coming back to
 * the page all show the same list. The address holds ids; their names are looked up once.
 */
export function useShipmentFilters(lang: string) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const search = useSearchParams().toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(search)), [search]);
  const params = useMemo(() => filterParams(filters), [filters]);
  /** Null: looked up, and the company has no such record. */
  const [names, setNames] = useState<Record<string, string | null>>({});

  const unnamed = new URLSearchParams();
  for (const key of ID_FILTERS) {
    const ids = filters[key].filter((id) => !(id in names));
    if (ids.length) unnamed.set(key, ids.join(","));
  }
  const lookup = unnamed.toString();

  useEffect(() => {
    if (!lookup) return;
    const controller = new AbortController();
    authedApi<FilterLabels>(`/shipments/filter-labels?${lookup}`, { signal: controller.signal })
      .then(({ flights, travelers, assignees }) => {
        const asked = [...new URLSearchParams(lookup).values()].flatMap((v) => v.split(","));
        setNames((prev) => ({
          ...prev,
          ...Object.fromEntries(asked.map((id) => [id, null])),
          ...Object.fromEntries(flights.map((f) => [f.id, flightLine(f, lang)])),
          ...Object.fromEntries([...travelers, ...assignees].map((p) => [p.id, p.name])),
        }));
      })
      .catch(() => undefined); // The filters work without names; the chips show a placeholder.
    return () => controller.abort();
  }, [lookup, lang]);

  // Another company has none of these flights or people.
  const company = useRef(tenantId);
  useEffect(() => {
    if (!tenantId) return;
    if (company.current && company.current !== tenantId) change(NO_FILTERS);
    company.current = tenantId;
  }, [tenantId]);

  return {
    filters,
    params,
    count: countFilters(filters),
    names,
    /** Remembers the names of records just picked, which need no lookup. */
    learn: (picked: { id: string; label: string }[]) =>
      setNames((prev) => ({ ...prev, ...Object.fromEntries(picked.map((p) => [p.id, p.label])) })),
    change,
    clear: () => change(NO_FILTERS),
  };
}

export type ShipmentFiltersState = ReturnType<typeof useShipmentFilters>;

/** Reads the address again, so two quick changes do not undo each other. */
function change(patch: Partial<ShipmentFilters>) {
  const now = window.location.search;
  const next = withFilters(now, { ...readFilters(new URLSearchParams(now)), ...patch });
  window.history.replaceState(null, "", next ? `?${next}` : window.location.pathname);
}
