"use client";

import { Check, ChevronDown, Search, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useEffect, useId, useState, type ReactNode } from "react";
import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export interface Picked {
  id: string;
  label: string;
}

/** Like RemoteSelect, but several rows can be ticked; the list stays open while picking. */
export function RemoteMultiSelect<T extends { id: string }>({
  label,
  path,
  value,
  searchLabel,
  emptyLabel,
  placeholder,
  removeLabel,
  toLabel,
  onChange,
  action,
}: {
  label: string;
  path: string;
  value: Picked[];
  searchLabel: string;
  emptyLabel: string;
  placeholder: string;
  /** Names the button that drops one pick, e.g. "Remove {name}". */
  removeLabel: (name: string) => string;
  toLabel: (item: T) => string;
  onChange: (value: Picked[]) => void;
  /** Sits beside the field, such as a button that creates a missing one. */
  action?: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<T[] | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        const join = path.includes("?") ? "&" : "?";
        const search = q.trim() ? `&q=${encodeURIComponent(q.trim())}` : "";
        authedApi<Paginated<T>>(`${path}${join}limit=20${search}`, { signal: controller.signal })
          .then((res) => setItems(res.items))
          .catch(() => undefined);
      },
      q ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, path, q]);

  const picked = new Set(value.map((v) => v.id));
  const toggle = (item: T) =>
    onChange(
      picked.has(item.id)
        ? value.filter((v) => v.id !== item.id)
        : [...value, { id: item.id, label: toLabel(item) }],
    );

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Popover.Root
        modal
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setQ("");
        }}
      >
        <div className="flex gap-2">
          <Popover.Trigger
            id={id}
            type="button"
            role="combobox"
            className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-background px-3 text-start text-sm outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25"
          >
            <span className="truncate text-muted">{placeholder}</span>
            <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
          </Popover.Trigger>
          {action}
        </div>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={4}
            aria-label={label}
            className="z-60 w-(--radix-popover-trigger-width) min-w-64 overflow-hidden rounded-lg border border-line bg-background shadow-xl"
          >
            <div className="relative border-b border-line">
              <Search
                aria-hidden
                className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted"
              />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label={`${searchLabel}: ${label}`}
                placeholder={searchLabel}
                className="h-10 w-full bg-transparent ps-9 pe-3 text-sm outline-none"
              />
            </div>
            <ul role="listbox" aria-multiselectable className="max-h-60 overflow-y-auto p-1">
              {(items ?? []).map((item) => (
                <li
                  key={item.id}
                  role="option"
                  aria-selected={picked.has(item.id)}
                  onClick={() => toggle(item)}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm hover:bg-surface"
                >
                  {toLabel(item)}
                  <Check
                    aria-hidden
                    className={cn(
                      "size-4 shrink-0 text-accent-text",
                      !picked.has(item.id) && "invisible",
                    )}
                  />
                </li>
              ))}
            </ul>
            {items && items.length === 0 && (
              <p className="px-4 py-3 text-sm text-muted">{emptyLabel}</p>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {value.map((v) => (
            <li
              key={v.id}
              className="flex items-center gap-1 rounded-full bg-accent-soft py-1 ps-3 pe-1 text-sm text-accent-text"
            >
              {v.label}
              <button
                type="button"
                aria-label={removeLabel(v.label)}
                onClick={() => onChange(value.filter((x) => x.id !== v.id))}
                className="grid size-5 place-items-center rounded-full hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X aria-hidden className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
