/** Mirrors the backend list response (`src/common/pagination`). */
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export type SortOrder = "asc" | "desc";
export const PAGE_SIZES = [10, 20, 50, 100] as const;
