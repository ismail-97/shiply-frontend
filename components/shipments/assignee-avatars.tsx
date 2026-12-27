import { format } from "@/lib/i18n/format";
import { initials } from "@/lib/initials";
import type { Assignee, ShipmentsDict } from "@/lib/shipments/types";

const SHOWN = 3;
const CIRCLE =
  "grid size-6 place-items-center rounded-full text-[10px] font-semibold ring-2 ring-background";

/** Overlapping circles for the people on a shipment; past three, the rest become a "+N". */
export function AssigneeAvatars({
  dict,
  assignees,
}: {
  dict: ShipmentsDict;
  assignees: Assignee[];
}) {
  if (assignees.length === 0) return null;
  const rest = assignees.slice(SHOWN);
  const all = assignees.map((a) => a.name).join(", ");
  return (
    <span
      role="img"
      aria-label={format(dict.shipments.assignedTo, { names: all })}
      className="flex shrink-0 -space-x-1.5 rtl:space-x-reverse"
    >
      {assignees.slice(0, SHOWN).map((a) => (
        <span key={a.id} title={a.name} className={`${CIRCLE} bg-accent-soft text-accent-text`}>
          {initials(a.name)}
        </span>
      ))}
      {rest.length > 0 && (
        <span
          dir="ltr"
          title={rest.map((a) => a.name).join(", ")}
          className={`${CIRCLE} bg-surface text-muted`}
        >
          +{rest.length}
        </span>
      )}
    </span>
  );
}
