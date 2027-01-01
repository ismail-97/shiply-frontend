import { formatQuantity, perUnit } from "@/components/goods/unit";
import { formatMoney } from "@/components/travel/format";
import type { AmountRange, StockDict, StockedProduct } from "./types";

/** One badge per product in stock: how much is left, what it cost and what it sells for. */
export function ProductBadges({
  dict,
  lang,
  products,
}: {
  dict: StockDict;
  lang: string;
  products: StockedProduct[];
}) {
  if (products.length === 0) return null;
  const range = ({ currency, min, max }: AmountRange) =>
    [...new Set([min, max])].map((a) => formatMoney(a, currency, lang)).join(" – ");

  return (
    <ul aria-label={dict.stock.productsNow} className="flex flex-wrap gap-2">
      {products.map((p) => {
        const each = (ranges: AmountRange[]) =>
          ranges.length ? `${ranges.map(range).join(", ")} ${perUnit(dict.money, p.unit)}` : "—";
        return (
          <li
            key={`${p.id}-${p.unit}`}
            className="flex max-w-full min-w-0 flex-col gap-1 rounded-xl border border-line bg-background px-3 py-2 text-sm"
          >
            <span className="flex items-center justify-between gap-3">
              <bdi className="truncate font-semibold">{p.name}</bdi>
              <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text tabular-nums">
                {formatQuantity(p.quantity, p.unit, lang)}
              </span>
            </span>
            <span className="text-xs text-muted">
              {dict.goods.costShort}:{" "}
              <bdi className="font-medium text-foreground tabular-nums">{each(p.cost)}</bdi>
            </span>
            <span className="text-xs text-muted">
              {dict.goods.priceShort}:{" "}
              <bdi className="font-medium text-foreground tabular-nums">{each(p.price)}</bdi>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
