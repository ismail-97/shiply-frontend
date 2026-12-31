import { cn } from "@/lib/utils";
import type { Money } from "./types";

/** A dash while it is unknown, and red for a loss. */
export function Profit({ value, money }: { value: number | null; money: Money }) {
  if (value === null) return "—";
  return <span className={cn("font-semibold", value < 0 && "text-danger")}>{money(value)}</span>;
}
