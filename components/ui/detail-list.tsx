import type { ReactNode } from "react";

export interface Detail {
  label: string;
  value: ReactNode;
}

/** Label and value rows for a record. Empty values show a dash. */
export function DetailList({ items }: { items: Detail[] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {items.map((item) => (
        <div key={item.label} className="grid grid-cols-[9rem_1fr] gap-3 py-2.5">
          <dt className="text-muted">{item.label}</dt>
          <dd className="min-w-0 break-words">
            {item.value || item.value === 0 ? item.value : "—"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
