import { CircleDollarSign, Coins } from "lucide-react";
import Link from "next/link";
import type { DashboardData, DashboardDict } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

const TILES = [
  {
    key: "unpaid",
    Icon: CircleDollarSign,
    tone: "border-pay-unpaid-bd bg-pay-unpaid-bg text-pay-unpaid-fg",
  },
  {
    key: "partial",
    Icon: Coins,
    tone: "border-pay-partial-bd bg-pay-partial-bg text-pay-partial-fg",
  },
] as const;

export function PaymentTiles({
  counts,
  lang,
  dict,
}: {
  counts: DashboardData["payments"];
  lang: string;
  dict: Pick<DashboardDict, "payment">;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {TILES.map(({ key, Icon, tone }) => (
        <li key={key} className="min-w-0">
          <Link
            href={`/${lang}/shipments`}
            className={cn(
              "flex items-center gap-4 rounded-2xl border p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent",
              tone,
            )}
          >
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/60"
            >
              <Icon className="size-6" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-3xl font-semibold tabular-nums tracking-tight">
                {counts[key]}
              </span>
              <span className="truncate text-sm font-medium">{dict.payment[key]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
