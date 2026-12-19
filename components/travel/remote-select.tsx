"use client";

import { useEffect, useState } from "react";
import { Select } from "@/components/ui/select";
import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";

interface Props<T extends { id: string }> {
  label: string;
  /** List endpoint with any fixed filters, e.g. "/flights?sort=departs". */
  path: string;
  value: string;
  /** Label of the current value, shown even when the search results don't contain it. */
  selectedLabel?: string;
  searchLabel: string;
  placeholder: string;
  toLabel: (item: T) => string;
  /** `item` is missing when the current value is re-picked outside the search results. */
  onChange: (id: string, label: string, item?: T) => void;
  disabled?: boolean;
}

/** A select over a paginated endpoint: type to narrow, the server returns the first 20 matches. */
export function RemoteSelect<T extends { id: string }>({
  label,
  path,
  value,
  selectedLabel,
  searchLabel,
  placeholder,
  toLabel,
  onChange,
  disabled,
}: Props<T>) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<T[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const join = path.includes("?") ? "&" : "?";
      const search = q.trim() ? `&q=${encodeURIComponent(q.trim())}` : "";
      authedApi<Paginated<T>>(`${path}${join}limit=20${search}`, { signal: controller.signal })
        .then((res) => setItems(res.items))
        .catch(() => undefined); // the form's submit surfaces real errors
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, q]);

  const options = items.map((i) => ({ id: i.id, label: toLabel(i) }));
  if (value && !options.some((o) => o.id === value))
    options.unshift({ id: value, label: selectedLabel ?? value });

  return (
    <div className="flex flex-col gap-1.5">
      <Select
        label={label}
        value={value}
        disabled={disabled}
        onChange={(e) =>
          onChange(
            e.target.value,
            options.find((o) => o.id === e.target.value)?.label ?? "",
            items.find((i) => i.id === e.target.value),
          )
        }
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </Select>
      <input
        type="search"
        disabled={disabled}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label={`${searchLabel}: ${label}`}
        placeholder={searchLabel}
        className="h-8 w-full rounded-lg border border-line bg-transparent px-3 text-xs outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
    </div>
  );
}
