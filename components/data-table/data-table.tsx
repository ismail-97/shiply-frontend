"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { useState, type ReactNode, type SyntheticEvent } from "react";
import { DetailList } from "@/components/ui/detail-list";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { SelectAll } from "@/components/ui/select-all";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PaginatedQuery } from "@/hooks/use-paginated-query";
import type { Selection } from "@/hooks/use-selection";
import { cn } from "@/lib/utils";
import { DataTablePagination } from "./data-table-pagination";
import type { Column, TableDict } from "./types";

interface Props<T> {
  columns: Column<T>[];
  query: PaginatedQuery<T>;
  getRowId: (row: T) => string;
  dict: TableDict;
  /** Filters and actions shown beside the search box. */
  toolbar?: ReactNode;
  emptyTitle?: string;
  /** Shown under the empty message, e.g. a way to clear filters. */
  emptyAction?: ReactNode;
  /** For pages that put the search box elsewhere. */
  hideSearch?: boolean;
  /** Heading of the drawer that opens when a row is clicked. */
  rowTitle: (row: T) => string;
  /** Buttons above the drawer's content. `close` closes the drawer. */
  renderActions?: (row: T, close: () => void) => ReactNode;
  /** Drawer content. Without it the drawer lists the row's columns. */
  renderDetail?: (row: T, close: () => void) => ReactNode;
  /** While set, rows are ticked instead of opened. */
  selecting?: { selection: Selection; allLabel: string; rowLabel: (row: T) => string };
}

/** Table over a `usePaginatedQuery`: server-side search, sort and paging with loading, empty and error states. */
export function DataTable<T>({
  columns,
  query,
  getRowId,
  dict,
  toolbar,
  emptyTitle,
  emptyAction,
  hideSearch,
  rowTitle,
  renderActions,
  renderDetail,
  selecting,
}: Props<T>) {
  const { items, meta, loading, error, sort } = query;
  const firstLoad = loading && !meta;
  const [picked, setPicked] = useState<T | null>(null);
  // Prefer the reloaded row, so the drawer follows edits made while it is open.
  const open = picked && (items.find((r) => getRowId(r) === getRowId(picked)) ?? picked);

  const close = () => setPicked(null);

  /** Clicks on controls, and on menus rendered outside the row, are theirs, not the row's. */
  function openRow(row: T, e: SyntheticEvent<HTMLElement>) {
    const target = e.target as HTMLElement;
    if (!e.currentTarget.contains(target)) return;
    if (target.closest("a, button, select, input, label")) return;
    if (selecting) toggle(row);
    else setPicked(row);
  }

  function toggle(row: T) {
    const id = getRowId(row);
    selecting?.selection.set([id], !selecting.selection.ids.has(id));
  }

  return (
    <section className="rounded-xl border border-line bg-background">
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 border-b border-line p-3",
          hideSearch && !toolbar && "hidden",
        )}
      >
        {!hideSearch && (
          <label className="relative w-full max-w-xs">
            <span className="sr-only">{dict.search}</span>
            <Search
              aria-hidden
              className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted"
            />
            <input
              type="search"
              value={query.q}
              onChange={(e) => query.setQuery(e.target.value)}
              placeholder={dict.search}
              className="h-9 w-full rounded-lg border border-line bg-transparent ps-9 pe-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
            />
          </label>
        )}
        {toolbar}
      </div>

      {error && !meta ? (
        <div
          role="alert"
          className="flex flex-col items-center gap-3 px-4 py-12 text-center text-sm"
        >
          <p className="text-muted">{dict.loadError}</p>
          <Button variant="outline" size="sm" onClick={query.refetch}>
            {dict.retry}
          </Button>
        </div>
      ) : (
        <div
          className={cn("transition-opacity", loading && !firstLoad && "opacity-60")}
          aria-busy={loading}
        >
          {/* Rows scroll inside the table, under a header that stays, so the page does not. */}
          <Table wrapperClassName="max-h-[calc(100dvh-20rem)] min-h-40 overflow-y-auto">
            <TableHeader>
              <TableRow>
                {selecting && (
                  <TableHead className="sticky top-0 z-10 w-10 bg-background">
                    <SelectAll
                      ids={items.map(getRowId)}
                      selection={selecting.selection}
                      label={selecting.allLabel}
                    />
                  </TableHead>
                )}
                {columns.map((c) => {
                  const active = c.sortKey && sort?.sort === c.sortKey;
                  const Icon = !active ? ArrowUpDown : sort?.order === "asc" ? ArrowUp : ArrowDown;
                  return (
                    <TableHead
                      key={c.key}
                      aria-sort={
                        active ? (sort?.order === "asc" ? "ascending" : "descending") : undefined
                      }
                      className={cn("sticky top-0 z-10 bg-background", c.className)}
                    >
                      {c.sortKey ? (
                        <button
                          type="button"
                          onClick={() => query.toggleSort(c.sortKey!)}
                          className="inline-flex items-center gap-1 rounded hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          {c.header}
                          <Icon aria-hidden className={cn("size-3.5", !active && "opacity-40")} />
                        </button>
                      ) : (
                        c.header
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {firstLoad
                ? Array.from({ length: 5 }, (_, i) => (
                    <TableRow key={i}>
                      {selecting && <TableCell />}
                      {columns.map((c) => (
                        <TableCell key={c.key}>
                          <Skeleton className="h-4 w-3/4" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : items.map((row) => (
                    <TableRow
                      key={getRowId(row)}
                      tabIndex={0}
                      onClick={(e) => openRow(row, e)}
                      onKeyDown={(e) => e.key === "Enter" && openRow(row, e)}
                      className={cn(
                        "cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                        selecting?.selection.ids.has(getRowId(row)) && "bg-accent-soft",
                      )}
                    >
                      {selecting && (
                        <TableCell>
                          <input
                            type="checkbox"
                            aria-label={selecting.rowLabel(row)}
                            className="size-4 accent-accent"
                            checked={selecting.selection.ids.has(getRowId(row))}
                            onChange={() => toggle(row)}
                          />
                        </TableCell>
                      )}
                      {columns.map((c) => (
                        <TableCell key={c.key} className={c.className}>
                          {c.cell(row)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
          {!firstLoad && items.length === 0 && (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center text-sm">
              <p className="text-muted">
                {query.q ? dict.noResults : (emptyTitle ?? dict.emptyTitle)}
              </p>
              {emptyAction}
            </div>
          )}
          {error && meta && (
            <p
              role="alert"
              className="border-t border-line px-4 py-2 text-center text-sm text-danger"
            >
              {dict.loadError}
            </p>
          )}
        </div>
      )}

      {meta && (
        <DataTablePagination
          meta={meta}
          dict={dict}
          count={items.length}
          disabled={loading}
          onPage={query.setPage}
          onLimit={query.setLimit}
        />
      )}

      <Drawer
        open={open !== null}
        onClose={close}
        title={open ? rowTitle(open) : ""}
        closeLabel={dict.close}
      >
        {open && (
          <div className="flex flex-col gap-5">
            {renderActions?.(open, close)}
            {renderDetail?.(open, close) ?? (
              <DetailList items={columns.map((c) => ({ label: c.header, value: c.cell(open) }))} />
            )}
          </div>
        )}
      </Drawer>
    </section>
  );
}
