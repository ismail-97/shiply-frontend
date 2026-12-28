import type { Dictionary } from "@/app/[lang]/dictionaries";
import { formatMoney } from "@/components/travel/format";
import { cn } from "@/lib/utils";
import { totalsOf, type Line } from "./calculate";

/** Cost, sales and what is left. Owner and admin only. */
export function GoodsTotals({
  dict,
  lang,
  lines,
  currency,
}: {
  dict: Pick<Dictionary, "goods">;
  lang: string;
  lines: readonly Line[];
  currency: string;
}) {
  const t = dict.goods;
  const { sales, cost, profit } = totalsOf(lines, currency);
  const money = (minor: number | null) =>
    minor === null ? "—" : formatMoney(minor, currency, lang);
  return (
    <dl className="grid grid-cols-3 gap-2 rounded-lg bg-surface p-3 text-sm">
      {[
        { label: t.totalCost, value: cost },
        { label: t.sales, value: sales },
        { label: t.profit, value: profit, strong: true },
      ].map(({ label, value, strong }) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-muted">{label}</dt>
          <dd
            className={cn(
              "break-words",
              strong && "font-semibold",
              strong && value !== null && value < 0 && "text-danger",
            )}
          >
            {money(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
