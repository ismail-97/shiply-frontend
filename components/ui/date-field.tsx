"use client";

import { dateText } from "@/lib/dates";
import { useLang } from "@/hooks/use-lang";
import { CalendarDays } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `2030-04-05` to `05/04/2030`; anything that is not a date gives an empty string. */
export function isoToDisplay(iso: string): string {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** `05/04/2030` to `2030-04-05`, or "" when it is incomplete or not a real day (31/02). */
export function displayToIso(text: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return "";
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : "";
}

/** Digits only, with the slashes put in as they are typed. */
function mask(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean);
  return parts.join("/");
}

/**
 * A date shown like every other ("29 Dec 2026") and typed as dd/mm/yyyy, with a calendar to pick
 * from. The value is `yyyy-mm-dd`, or "" while the date is incomplete.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
  hint,
  disabled,
  pickLabel = "Calendar",
  className,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
  /** Names the calendar button. */
  pickLabel?: string;
  className?: string;
}) {
  const id = useId();
  const lang = useLang();
  const [text, setText] = useState(isoToDisplay(value));
  const [typing, setTyping] = useState(false);
  const native = useRef<HTMLInputElement>(null);

  // A value set from outside (a template, "same as departure") replaces what was typed. Adjusting
  // during render, not in an effect, so there is no frame showing the old text.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (displayToIso(text) !== value) setText(isoToDisplay(value));
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          // Digits and slashes read left to right; the written date follows the page.
          dir={typing ? "ltr" : undefined}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/yyyy"
          disabled={disabled}
          value={!typing && value ? dateText(new Date(`${value}T00:00:00Z`), lang, "UTC") : text}
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const next = mask(e.target.value);
            setText(next);
            onChange(displayToIso(next));
          }}
          className={cn(
            "h-10 w-full rounded-lg border bg-transparent pr-11 pl-3 text-left text-sm outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/25 disabled:opacity-60",
            // Physical sides: the icon follows the page's direction, not this input's.
            "rtl:pr-3 rtl:pl-11 rtl:text-right",
            error ? "border-red-500" : "border-black/15 dark:border-white/20",
          )}
        />
        <button
          type="button"
          disabled={disabled}
          aria-label={`${pickLabel}: ${label}`}
          onClick={() => native.current?.showPicker?.()}
          className="absolute inset-y-0 end-1.5 my-auto grid size-8 place-items-center rounded-md text-muted hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-60"
        >
          <CalendarDays aria-hidden className="size-4" />
        </button>
        {/* Only the calendar: what is read and typed is the text above. */}
        <input
          ref={native}
          type="date"
          tabIndex={-1}
          aria-hidden
          value={value}
          onChange={(e) => {
            setText(isoToDisplay(e.target.value));
            onChange(e.target.value);
          }}
          className="pointer-events-none absolute end-1.5 bottom-0 size-0 opacity-0"
        />
      </div>
      {error ? (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-black/60 dark:text-white/60">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * A date and time of day: the date as dd/mm/yyyy, the time as the browser shows it. The value is
 * `yyyy-mm-ddTHH:mm`, or "" while either part is missing.
 */
export function DateTimeField({
  label,
  value,
  onChange,
  disabled,
  pickLabel,
}: {
  label: string;
  value: string;
  onChange: (local: string) => void;
  disabled?: boolean;
  pickLabel?: string;
}) {
  const id = useId();
  const [date, setDate] = useState(value.slice(0, 10));
  const [time, setTime] = useState(value.slice(11, 16));

  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    if (value) {
      setDate(value.slice(0, 10));
      setTime(value.slice(11, 16));
    }
  }

  const emit = (d: string, t: string) => onChange(d && t ? `${d}T${t}` : "");

  return (
    <div className="grid grid-cols-[1fr_7.5rem] items-end gap-2">
      <DateField
        label={label}
        value={date}
        disabled={disabled}
        pickLabel={pickLabel}
        onChange={(d) => {
          setDate(d);
          emit(d, time);
        }}
      />
      <input
        aria-label={`${label} (HH:mm)`}
        id={`${id}-time`}
        type="time"
        disabled={disabled}
        value={time}
        onChange={(e) => {
          setTime(e.target.value);
          emit(date, e.target.value);
        }}
        className="h-10 w-full rounded-lg border border-black/15 bg-transparent px-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 disabled:opacity-60 dark:border-white/20"
      />
    </div>
  );
}
