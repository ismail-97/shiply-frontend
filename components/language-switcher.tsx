"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { localeNames, locales, type Locale } from "@/lib/i18n/config";
import { rememberLocale } from "@/lib/i18n/locale-cookie";

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function change(next: Locale) {
    setOpen(false);
    if (next === current) return;
    // Remember the choice (the proxy honours it on future visits), then swap the locale segment.
    rememberLocale(next);
    const rest = pathname.replace(/^\/[^/]+/, "");
    router.push(`/${next}${rest}${window.location.search}`);
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-10 items-center justify-center gap-2 rounded-full border border-black/12 bg-white text-sm sm:size-auto sm:h-10 sm:justify-start sm:ps-3.5 sm:pe-3 font-medium text-foreground shadow-[0_1px_0_rgba(0,0,0,0.04)] transition hover:border-black/25 hover:bg-black/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Globe />
        <span className="hidden uppercase tracking-wide sm:inline">{current}</span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className={`hidden size-4 text-black/45 transition-transform sm:block ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute end-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-black/10 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(20,30,25,0.25)]"
        >
          {locales.map((l) => {
            const active = l === current;
            return (
              <li key={l} role="option" aria-selected={active}>
                <button
                  type="button"
                  lang={l}
                  onClick={() => change(l)}
                  className={
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition-colors " +
                    (active
                      ? "bg-accent/10 font-semibold text-accent-text"
                      : "text-foreground hover:bg-black/5")
                  }
                >
                  <span>{localeNames[l]}</span>
                  {active ? (
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  ) : (
                    <span className="text-xs uppercase text-black/40">{l}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Globe() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-[18px] text-accent-text"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
}
