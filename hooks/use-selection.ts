"use client";

import { useState } from "react";

/** Rows ticked by id. Starts over when `scope` changes, so nothing stays ticked out of sight. */
export function useSelection(scope: string) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  const [seen, setSeen] = useState(scope);
  if (seen !== scope) {
    setSeen(scope);
    setIds(new Set());
  }
  return {
    ids,
    set: (changed: string[], on: boolean) =>
      setIds((prev) => {
        const next = new Set(prev);
        for (const id of changed)
          if (on) next.add(id);
          else next.delete(id);
        return next;
      }),
    clear: () => setIds(new Set()),
  };
}

export type Selection = ReturnType<typeof useSelection>;
