"use client";

import { Avatar } from "@/components/ui/avatar";
import { format } from "@/lib/i18n/format";
import { useOwnAvatar } from "@/lib/profile";
import type { ShipmentAssignee, ShipmentsDict } from "@/lib/shipments/types";

const SHOWN = 3;
const CIRCLE = "size-6 text-[10px] ring-2 ring-background";

/** Overlapping circles for the people on a shipment; past three, the rest become a "+N". */
export function AssigneeAvatars({
  dict,
  assignees,
}: {
  dict: ShipmentsDict;
  assignees: ShipmentAssignee[];
}) {
  // Newer than what the shipment came with, when the person has just changed it.
  const own = useOwnAvatar();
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
        <Avatar
          key={a.id}
          name={a.name}
          url={own?.userId === a.id ? own.avatarUrl : a.avatarUrl}
          title={a.name}
          className={CIRCLE}
        />
      ))}
      {rest.length > 0 && (
        <span
          dir="ltr"
          title={rest.map((a) => a.name).join(", ")}
          className={`${CIRCLE} grid place-items-center rounded-full bg-surface font-semibold text-muted`}
        >
          +{rest.length}
        </span>
      )}
    </span>
  );
}
