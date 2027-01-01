import Link from "next/link";
import type { ReactNode } from "react";
import { formatKg, formatMoney } from "@/components/travel/format";
import type { CurrencyAmount, DashboardDict, StockTotals } from "@/lib/dashboard/types";
import { format } from "@/lib/i18n/format";

/** What is in stock right now and what it is worth. Opens the stock. */
export function StockTile({
  stock,
  lang,
  dict: t,
}: {
  stock: StockTotals;
  lang: string;
  dict: DashboardDict["dashboard"];
}) {
  const money = (amounts: CurrencyAmount[]) =>
    amounts.length === 0
      ? "—"
      : amounts.map(({ currency, amount }) => (
          <bdi key={currency} className="block">
            {formatMoney(amount, currency, lang)}
          </bdi>
        ));
  return (
    <Link
      href={`/${lang}/stock`}
      className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-background p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent sm:grid-cols-3"
    >
      <Figure
        label={t.stockWeight}
        note={
          stock.unweighedPieces > 0 && format(t.stockUnweighed, { count: stock.unweighedPieces })
        }
      >
        {formatKg(stock.weightKg, lang)}
      </Figure>
      <Figure label={t.stockCost}>{money(stock.cost)}</Figure>
      <Figure
        label={t.stockPrice}
        note={stock.unpriced > 0 && format(t.unpriced, { n: stock.unpriced })}
      >
        {money(stock.price)}
      </Figure>
    </Link>
  );
}

function Figure({
  label,
  note,
  children,
}: {
  label: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-2xl font-semibold tabular-nums tracking-tight">{children}</span>
      {note && <span className="text-xs text-muted">{note}</span>}
    </span>
  );
}
