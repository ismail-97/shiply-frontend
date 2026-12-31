import type { ReactNode } from "react";
import { formatQuantity, perUnit } from "@/components/goods/unit";
import { formatKg, formatMoney } from "@/components/travel/format";
import { format } from "@/lib/i18n/format";
import type { Quote, QuoteLine } from "@/lib/money/types";
import type { ShipmentsDict } from "@/lib/shipments/types";

export function QuoteCard({
  dict,
  lang,
  quote,
  actions,
}: {
  dict: ShipmentsDict;
  lang: string;
  quote: Quote;
  actions?: ReactNode;
}) {
  const t = dict.money;
  const money = (minor: number) => formatMoney(minor, quote.currency, lang);
  const basis = (l: QuoteLine) =>
    [
      // Items by kg are charged by weight, goods by their quantity.
      l.kind === "goods" || l.unit === "unit"
        ? formatQuantity(l.quantity, l.unit ?? "unit", lang)
        : formatKg(l.weightKg ?? 0, lang),
      l.unitAmount !== null && `${money(l.unitAmount)} ${perUnit(t, l.unit ?? "kg")}`,
      l.manual && t.byHand,
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <section className="rounded-xl border border-line bg-background p-4 text-sm">
      <h2 className="font-semibold">{t.price}</h2>
      <p className="mb-2 text-xs text-muted">
        {quote.invoiceNumber ? format(t.invoice, { number: quote.invoiceNumber }) : t.estimate}
      </p>
      <ul className="divide-y divide-line">
        {quote.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-3 py-2">
            <span>
              <span className="font-medium">{l.categoryName}</span>
              <span className="block text-xs text-muted">{basis(l)}</span>
            </span>
            {l.amount === null ? (
              <span className="shrink-0 text-danger">{t.noPrice}</span>
            ) : (
              <span className="shrink-0">{money(l.amount)}</span>
            )}
          </li>
        ))}
        {quote.adjustments.map((a, i) => (
          <li key={`a${i}`} className="flex justify-between gap-3 py-2">
            <span>{a.label}</span>
            <span className="shrink-0">{money(a.amount)}</span>
          </li>
        ))}
        {quote.charges.map((c, i) => (
          <li key={`c${i}`} className="flex justify-between gap-3 py-2">
            <span className="min-w-0 break-words">{c.label}</span>
            {c.amount === null ? (
              <span className="shrink-0 text-danger">{t.noRate}</span>
            ) : (
              <span className="shrink-0">{money(c.amount)}</span>
            )}
          </li>
        ))}
      </ul>
      {quote.total !== null && (
        <dl className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
          {[
            [t.total, quote.total],
            [t.paid, quote.paid],
            [t.balance, quote.balance ?? quote.total],
          ].map(([label, value], i) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className={i === 1 ? "text-muted" : "font-medium"}>{label}</dt>
              <dd className={i === 1 ? "text-muted" : "font-semibold"}>{money(value as number)}</dd>
            </div>
          ))}
        </dl>
      )}
      {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}
