"use client";

import { RemoteMultiSelect, type Picked } from "@/components/travel/remote-multi-select";
import { format } from "@/lib/i18n/format";
import type { Assignee, ShipmentsDict } from "@/lib/shipments/types";

/** Picks the team members who work on a shipment. */
export function AssigneesField({
  dict,
  value,
  onChange,
}: {
  dict: ShipmentsDict;
  value: Picked[];
  onChange: (value: Picked[]) => void;
}) {
  const t = dict.shipments;
  return (
    <div className="flex flex-col gap-1.5">
      <RemoteMultiSelect<Assignee>
        label={t.assignees}
        path="/shipments/assignee-options?sort=name"
        value={value}
        searchLabel={dict.table.search}
        emptyLabel={dict.table.noResults}
        placeholder={t.chooseAssignees}
        removeLabel={(name) => format(t.dropCustomer, { name })}
        toLabel={(a) => a.name}
        onChange={onChange}
      />
      <p className="text-xs text-muted">{t.assigneesHint}</p>
    </div>
  );
}
