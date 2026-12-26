"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import type { FlightTemplate } from "./types";

/**
 * The flight number box of a new flight. Saved flight numbers that match what is typed are offered;
 * picking one hands the whole template over so the form can fill in the rest. Any number can still be
 * typed.
 */
export function FlightNumberField({
  label,
  hint,
  value,
  error,
  onChange,
  onPick,
}: {
  label: string;
  hint: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  onPick: (template: FlightTemplate) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<FlightTemplate[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        const q = value.trim() ? `&q=${encodeURIComponent(value.trim())}` : "";
        authedApi<Paginated<FlightTemplate>>(
          `/flight-templates?sort=number&archived=active&limit=8${q}`,
          { signal: controller.signal },
        )
          .then((res) => {
            setItems(res.items);
            setActive(0);
          })
          .catch(() => undefined); // typing a number by hand still works
      },
      value ? 250 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, value]);

  const shown = open && items.length > 0;

  function choose(template: FlightTemplate) {
    onPick(template);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!shown) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const by = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => Math.max(0, Math.min(items.length - 1, a + by)));
    } else if (e.key === "Enter") {
      e.preventDefault(); // not the form's submit
      choose(items[active]);
    } else if (e.key === "Escape") {
      e.stopPropagation(); // closes the list, not the dialog
      setOpen(false);
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-invalid={error ? true : undefined}
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={cn(
          "h-10 w-full rounded-lg border bg-transparent px-3 text-sm outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/25",
          error ? "border-red-500" : "border-black/15 dark:border-white/20",
        )}
      />
      {shown && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-lg border border-line bg-background p-1 shadow-xl"
        >
          {items.map((t, i) => (
            <li
              key={t.id}
              role="option"
              aria-selected={i === active}
              // Before the input loses focus, so the list is still there to be clicked.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(t);
              }}
              onMouseMove={() => setActive(i)}
              className={cn(
                "flex cursor-pointer flex-col gap-0.5 rounded-md px-3 py-2 text-sm",
                i === active && "bg-surface",
              )}
            >
              <span className="font-medium" dir="ltr">
                {t.flightNumber}
              </span>
              <span className="text-xs text-muted">
                {t.airline.name} · {t.originCity} → {t.destinationCity} · {t.departsTime}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : (
        <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}
