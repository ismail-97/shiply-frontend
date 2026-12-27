"use client";

import { useCallback, useEffect, useState } from "react";
import { authedApi, useSession } from "@/lib/auth/session";
import { ApiError } from "@/lib/http";
import type { Paginated, SortOrder } from "@/lib/pagination";

type Filters = Record<string, string | undefined>;

interface Options {
  /** Backend list endpoint, e.g. "/customers". */
  path: string;
  pageSize?: number;
  initialSort?: { sort: string; order: SortOrder };
  initialFilters?: Filters;
  /** Change it to reload after something outside the list changed. */
  refreshKey?: number;
  /** A search term owned (and debounced) by the caller, replacing the built-in one. */
  search?: string;
  /** Filters owned by the caller, sent along with the ones set here. */
  params?: Record<string, string>;
}

interface Result<T> {
  key: string;
  data?: Paginated<T>;
  error?: ApiError;
}

/**
 * Server-side pagination, search, sort and filters for a list endpoint. Changing any of them refetches;
 * the previous rows stay on screen until the new ones arrive, and a stale response never overwrites a newer one.
 * The key includes the active company, so switching company reloads the list.
 */
export function usePaginatedQuery<T>({
  path,
  pageSize = 10,
  initialSort,
  initialFilters = {},
  refreshKey = 0,
  search: external,
  params: externalParams = {},
}: Options) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;

  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(pageSize);
  const [q, setQState] = useState("");
  const [search, setSearch] = useState(""); // debounced copy of q
  const [sort, setSortState] = useState(initialSort);
  const [filters, setFiltersState] = useState<Filters>(initialFilters);
  const [nonce, setNonce] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: "" });

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  // A new term or filter starts again from the first page.
  const outside = JSON.stringify([external, externalParams]);
  const [seen, setSeen] = useState(outside);
  if (seen !== outside) {
    setSeen(outside);
    setPage(1);
  }
  const term = external ?? search;

  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (term) params.set("q", term);
  if (sort) {
    params.set("sort", sort.sort);
    params.set("order", sort.order);
  }
  for (const [k, v] of Object.entries({ ...filters, ...externalParams })) if (v) params.set(k, v);
  const query = params.toString();
  const key = `${tenantId}|${path}|${query}|${nonce}|${refreshKey}`;

  useEffect(() => {
    if (!tenantId) return;
    const controller = new AbortController();
    authedApi<Paginated<T>>(`${path}?${query}`, { signal: controller.signal })
      .then((data) => setResult({ key, data }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult((prev) => ({
          key,
          data: prev.data,
          error: err instanceof ApiError ? err : new ApiError(0, "UNKNOWN"),
        }));
      });
    return () => controller.abort();
  }, [key, tenantId, path, query]);

  const setQuery = useCallback((value: string) => {
    setQState(value);
    setPage(1);
  }, []);
  const setLimit = useCallback((value: number) => {
    setLimitState(value);
    setPage(1);
  }, []);
  const setFilter = useCallback((name: string, value: string | undefined) => {
    setFiltersState((f) => ({ ...f, [name]: value }));
    setPage(1);
  }, []);
  /** Clicking the active column flips the direction; a new column starts ascending. */
  const toggleSort = useCallback((column: string) => {
    setSortState((s) =>
      s?.sort === column
        ? { sort: column, order: s.order === "asc" ? "desc" : "asc" }
        : { sort: column, order: "asc" },
    );
    setPage(1);
  }, []);
  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return {
    items: result.data?.items ?? [],
    meta: result.data?.meta,
    loading: result.key !== key,
    error: result.key === key ? result.error : undefined,
    page,
    limit,
    q: external ?? q,
    sort,
    filters,
    setPage,
    setLimit,
    setQuery,
    setFilter,
    toggleSort,
    refetch,
  };
}

export type PaginatedQuery<T> = ReturnType<typeof usePaginatedQuery<T>>;
