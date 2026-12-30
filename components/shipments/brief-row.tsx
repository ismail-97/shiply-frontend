"use client";

import { Check, Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { MasterDict } from "@/components/master/types";
import { Button } from "@/components/ui/button";
import { RemoveButton } from "@/components/ui/remove-button";

const quiet =
  "size-8 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text dark:hover:bg-accent-soft";

/**
 * Which rows of an editor show their fields. The others are one line each. Rows that are not
 * filled in yet stay open, so nothing that blocks saving is ever out of sight.
 */
export function useOpenRows<R extends { key: string }>(
  rows: readonly R[],
  isValid: (row: R) => boolean,
) {
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(rows.filter((r) => !isValid(r)).map((r) => r.key)),
  );
  return {
    isOpen: (row: R) => open.has(row.key),
    /** Opens this row and folds the finished ones. */
    edit: (key: string) =>
      setOpen(new Set([key, ...rows.filter((r) => !isValid(r)).map((r) => r.key)])),
    fold: (key: string) => setOpen((was) => new Set([...was].filter((k) => k !== key))),
  };
}

/** One line of a shipment: what it is, its figures, and the way into its fields. */
export function BriefRow({
  dict,
  name,
  details,
  amount,
  onEdit,
  onRemove,
}: {
  dict: MasterDict;
  name: string;
  details: ReactNode;
  amount?: ReactNode;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={name}
      className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name}</p>
        <p className="text-xs text-muted">{details}</p>
      </div>
      {amount && <span className="shrink-0">{amount}</span>}
      <span className="flex shrink-0 items-center">
        <RemoveButton
          words={dict.master}
          label={dict.master.remove}
          name={name}
          onConfirm={onRemove}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={quiet}
          aria-label={`${dict.master.edit}: ${name}`}
          title={dict.master.edit}
          onClick={onEdit}
        >
          <Pencil aria-hidden className="size-4" />
        </Button>
      </span>
    </div>
  );
}

/** Folds a row back to its one line, once it is filled in. */
export function DoneButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={quiet}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Check aria-hidden className="size-4" />
    </Button>
  );
}
