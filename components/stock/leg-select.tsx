import { RemoteSelect } from "@/components/travel/remote-select";
import { legLabel } from "@/lib/shipments/format";
import type { LegOption } from "@/lib/shipments/types";
import type { StockDict, StockLeg } from "./types";

/** Any flight of any ticket, past ones too, or none. */
export function LegSelect({
  dict,
  lang,
  leg,
  hint,
  onChange,
}: {
  dict: StockDict;
  lang: string;
  leg: StockLeg | null;
  hint: string;
  onChange: (leg: StockLeg | null) => void;
}) {
  const t = dict.stock;
  return (
    <div className="flex flex-col gap-1.5">
      <RemoteSelect<LegOption>
        label={t.from}
        path="/shipments/leg-options?when=all&sort=departs&order=desc"
        value={leg?.id ?? ""}
        selectedLabel={leg?.name}
        searchLabel={dict.table.search}
        emptyLabel={dict.table.noResults}
        placeholder={t.noTicket}
        toLabel={(l) => legLabel(l, lang)}
        onChange={(id, name) => onChange(id ? { id, name } : null)}
      />
      <p className="text-xs text-muted">{hint}</p>
    </div>
  );
}
