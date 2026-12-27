"use client";

import { useEffect, useRef, useState } from "react";
import { authedApi, useSession } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";

const PAGE = 20;
/** The most the API returns at once; used to reload what is already on screen in few requests. */
const CHUNK = 100;

interface State<T> {
  items: T[];
  total: number | null;
  failed: boolean;
  /** The `refreshKey` the items were loaded for. */
  loadedFor: number;
}

/**
 * A list that grows by 20 on demand until there is nothing left. When `refreshKey` or the path changes,
 * everything already shown is loaded again, so rows that moved elsewhere disappear without collapsing
 * the list back to its first page.
 */
export function useLoadMore<T extends { id: string }>(path: string, refreshKey = 0) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const [wanted, setWanted] = useState(PAGE);
  const [state, setState] = useState<State<T>>({
    items: [],
    total: null,
    failed: false,
    loadedFor: -1,
  });
  const loaded = useRef({ key: "", count: 0 });

  useEffect(() => {
    if (!tenantId) return;
    const key = `${tenantId}|${path}|${refreshKey}`;
    const controller = new AbortController();
    const fetchPage = (page: number, limit: number) =>
      authedApi<Paginated<T>>(`${path}&page=${page}&limit=${limit}`, {
        signal: controller.signal,
      });

    const append = loaded.current.key === key && wanted === loaded.current.count + PAGE;
    const requests = append
      ? [fetchPage(wanted / PAGE, PAGE)]
      : wanted <= CHUNK
        ? [fetchPage(1, wanted)]
        : Array.from({ length: Math.ceil(wanted / CHUNK) }, (_, i) => fetchPage(i + 1, CHUNK));

    Promise.all(requests)
      .then((pages) => {
        const fresh = pages.flatMap((p) => p.items);
        loaded.current = { key, count: wanted };
        setState((prev) => {
          // Rows created meanwhile shift the pages, so the next one can repeat a row.
          const seen = new Set(append ? prev.items.map((i) => i.id) : []);
          const added = fresh.filter((i) => !seen.has(i.id));
          return {
            items: append ? [...prev.items, ...added] : added.slice(0, wanted),
            total: pages[0].meta.total,
            failed: false,
            loadedFor: refreshKey,
          };
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState((prev) => ({ ...prev, failed: true }));
      });
    return () => controller.abort();
  }, [tenantId, path, refreshKey, wanted]);

  return {
    ...state,
    hasMore: state.total !== null && state.total > wanted,
    showMore: () => setWanted((w) => w + PAGE),
  };
}
