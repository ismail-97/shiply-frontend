import type { ReactNode } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";

export type TableDict = Dictionary["table"];

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Backend sort key. Omit to make the column unsortable. */
  sortKey?: string;
  className?: string;
}
