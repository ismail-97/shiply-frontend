"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "@/lib/i18n/format";
import { PAGE_SIZES, type PageMeta } from "@/lib/pagination";
import type { TableDict } from "./types";

interface Props {
  meta: PageMeta;
  dict: TableDict;
  count: number;
  disabled: boolean;
  onPage: (page: number) => void;
  onLimit: (limit: number) => void;
}

export function DataTablePagination({ meta, dict, count, disabled, onPage, onLimit }: Props) {
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const to = from + count - (count > 0 ? 1 : 0);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-3 text-sm text-muted">
      <span>{format(dict.showing, { from, to, total: meta.total })}</span>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          {dict.rowsPerPage}
          <select
            value={meta.limit}
            disabled={disabled}
            onChange={(e) => onLimit(Number(e.target.value))}
            className="h-8 rounded-lg border border-line bg-background px-2 text-foreground"
          >
            {PAGE_SIZES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <span aria-live="polite">
          {format(dict.pageOf, { page: meta.page, total: meta.totalPages })}
        </span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon"
            aria-label={dict.previous}
            disabled={disabled || meta.page <= 1}
            onClick={() => onPage(meta.page - 1)}
          >
            <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={dict.next}
            disabled={disabled || !meta.hasMore}
            onClick={() => onPage(meta.page + 1)}
          >
            <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </div>
  );
}
