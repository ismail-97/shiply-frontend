import type { Selection } from "@/hooks/use-selection";

/** Ticks every row on screen, and shows when only some of them are. */
export function SelectAll({
  ids,
  selection,
  label,
}: {
  ids: string[];
  selection: Selection;
  label: string;
}) {
  const chosen = ids.filter((id) => selection.ids.has(id)).length;
  return (
    <input
      type="checkbox"
      aria-label={label}
      title={label}
      className="size-4 shrink-0 accent-accent"
      disabled={ids.length === 0}
      checked={ids.length > 0 && chosen === ids.length}
      ref={(el) => {
        if (el) el.indeterminate = chosen > 0 && chosen < ids.length;
      }}
      onChange={(e) => selection.set(ids, e.target.checked)}
    />
  );
}
