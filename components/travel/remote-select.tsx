"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { Popover } from "radix-ui";
import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";

interface Props<T extends { id: string }> {
  label: string;
  /** List endpoint with any fixed filters, e.g. "/flights?sort=departs". */
  path: string;
  value: string;
  /** Label of the current value, shown even when the search results don't contain it. */
  selectedLabel?: string;
  searchLabel: string;
  emptyLabel: string;
  placeholder: string;
  toLabel: (item: T) => string;
  /** `item` is missing when the value is cleared. */
  onChange: (id: string, label: string, item?: T) => void;
  disabled?: boolean;
  /** Sits beside the field, such as a button that creates a missing one. */
  action?: ReactNode;
}

/** A dropdown over a paginated endpoint: type to narrow, the server returns the first 20 matches. */
export function RemoteSelect<T extends { id: string }>({
  label,
  path,
  value,
  selectedLabel,
  searchLabel,
  emptyLabel,
  placeholder,
  toLabel,
  onChange,
  disabled,
  action,
}: Props<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<T[] | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        const join = path.includes("?") ? "&" : "?";
        const search = q.trim() ? `&q=${encodeURIComponent(q.trim())}` : "";
        authedApi<Paginated<T>>(`${path}${join}limit=20${search}`, { signal: controller.signal })
          .then((res) => {
            setItems(res.items);
            setActive(0);
          })
          .catch(() => undefined); // the form's submit surfaces real errors
      },
      q ? 300 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, path, q]);

  const options = (items ?? []).map((item) => ({ id: item.id, label: toLabel(item), item }));
  const rows: { id: string; label: string; item?: T }[] = value
    ? [{ id: "", label: placeholder }, ...options]
    : options;

  function choose(row: (typeof rows)[number]) {
    onChange(row.id, row.id ? row.label : "", row.item);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const by = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => Math.max(0, Math.min(rows.length - 1, a + by)));
    } else if (e.key === "Enter") {
      e.preventDefault(); // not the surrounding form's submit
      if (rows[active]) choose(rows[active]);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {/* Modal, so the list still scrolls with the wheel inside a dialog or drawer. */}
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
            disabled={disabled}
            className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-background px-3 text-start text-sm outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className={cn("truncate", !value && "text-muted")}>
              {value ? (selectedLabel ?? value) : placeholder}
            </span>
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
                onKeyDown={onKeyDown}
                aria-label={`${searchLabel}: ${label}`}
                aria-controls={`${id}-list`}
                aria-activedescendant={rows[active] ? `${id}-${active}` : undefined}
                placeholder={searchLabel}
                className="h-10 w-full bg-transparent ps-9 pe-3 text-sm outline-none"
              />
            </div>
            <ul id={`${id}-list`} role="listbox" className="max-h-60 overflow-y-auto p-1">
              {rows.map((row, i) => (
                <li
                  key={row.id}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={row.id === value}
                  onClick={() => choose(row)}
                  onMouseMove={() => setActive(i)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm",
                    i === active && "bg-surface",
                    !row.id && "text-muted",
                  )}
                >
                  {row.label}
                  {row.id === value && (
                    <Check aria-hidden className="size-4 shrink-0 text-accent-text" />
                  )}
                </li>
              ))}
            </ul>
            {items && options.length === 0 && (
              <p className="px-4 py-3 text-sm text-muted">{emptyLabel}</p>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
