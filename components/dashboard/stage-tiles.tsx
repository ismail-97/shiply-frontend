import Link from "next/link";
import type { DashboardDict, OpenStatus } from "@/lib/dashboard/types";
import { BADGE_KEY, CARD_TONE, STATUSES } from "@/lib/shipments/status";
import { cn } from "@/lib/utils";

const OPEN = STATUSES.filter((s): s is OpenStatus => s !== "delivered");

export function StageTiles({
  counts,
  lang,
  dict,
}: {
  counts: Record<OpenStatus, number>;
  lang: string;
  dict: Pick<DashboardDict, "status">;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {OPEN.map((status) => (
        <li key={status} className="min-w-0">
          <Link
            href={`/${lang}/shipments?status=${status}`}
            className={cn(
              "flex h-full flex-col gap-1 rounded-2xl p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent",
              CARD_TONE[status].soft,
            )}
          >
            <span className="text-3xl font-semibold tabular-nums tracking-tight">
              {counts[status]}
            </span>
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <span
                aria-hidden
                className={cn("size-2 shrink-0 rounded-full", CARD_TONE[status].bar)}
              />
              <span className="truncate">{dict.status[BADGE_KEY[status]]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
