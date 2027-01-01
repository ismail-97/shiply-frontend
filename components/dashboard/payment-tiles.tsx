import { CircleDollarSign, Coins } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@/components/travel/format";
import { format } from "@/lib/i18n/format";
import type { DashboardDict, ToCollect } from "@/lib/dashboard/types";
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
  toCollect: { payments, owed },
  hrefOf,
  lang,
  dict,
}: {
  toCollect: ToCollect;
  /** Where each tile leads. */
  hrefOf: (status: "unpaid" | "partial") => string;
  lang: string;
  dict: Pick<DashboardDict, "dashboard" | "payment">;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {TILES.map(({ key, Icon, tone }) => (
        <li key={key} className="min-w-0">
          <Link
            href={hrefOf(key)}
            className={cn(
              "flex h-full items-center gap-4 rounded-2xl border p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent",
              tone,
            )}
          >
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/60"
            >
              <Icon className="size-6" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-3xl font-semibold tabular-nums tracking-tight">
                {payments[key]}
              </span>
              <span className="truncate text-sm font-medium">{dict.payment[key]}</span>
            </span>
            {(owed[key].amounts.length > 0 || owed[key].unpriced > 0) && (
              <span className="flex min-w-0 flex-col items-end text-end">
                <span className="text-xs">{dict.dashboard.remaining}</span>
                {owed[key].amounts.map(({ currency, amount }) => (
                  <bdi key={currency} className="text-lg leading-snug font-semibold tabular-nums">
                    {formatMoney(amount, currency, lang)}
                  </bdi>
                ))}
                {owed[key].unpriced > 0 && (
                  <span className="text-xs">
                    {format(dict.dashboard.unpriced, { n: owed[key].unpriced })}
                  </span>
                )}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
