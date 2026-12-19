"use client";

import { useState } from "react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/errors";
import { BADGE_KEY, CARD_TONE, STATUSES } from "@/lib/shipments/status";
import { cn } from "@/lib/utils";
import type { BackendStatus, ShipmentsDict } from "@/lib/shipments/types";
import { changeStatus } from "./change-status";

export function StatusSelect({
  dict,
  id,
  number,
  status,
  onChanged,
  small,
}: {
  dict: ShipmentsDict;
  id: string;
  number: number;
  status: BackendStatus;
  onChanged: () => void;
  small?: boolean;
}) {
  const [pending, setPending] = useState(false);

  async function change(next: BackendStatus) {
    setPending(true);
    try {
      await changeStatus(id, next);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    } finally {
      setPending(false);
    }
  }

  return (
    <select
      data-compact
      value={status}
      disabled={pending}
      onChange={(e) => void change(e.target.value as BackendStatus)}
      aria-label={`${dict.shipments.status} #${number}`}
      className={cn(
        "rounded-lg border border-line bg-background outline-none focus:border-accent focus:ring-2 focus:ring-accent/25",
        // Sized to the chosen status, not the longest one, where the browser can.
        small
          ? cn(
              "h-6 [field-sizing:content] border-transparent ps-2 text-[11px] font-semibold",
              CARD_TONE[status].soft,
            )
          : "h-8 px-2 text-xs",
      )}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {dict.status[BADGE_KEY[s]]}
        </option>
      ))}
    </select>
  );
}
