"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";

type Dict = Dictionary["showcase"];

const TICK_MS = 900;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Looping demo: a batch is created, its items arrive one by one, then it moves to done. */
export function BatchShowcase({ dict }: { dict: Dict }) {
  const [scenario, setScenario] = useState(0);
  const [step, setStep] = useState(0);
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const sc = dict.scenarios[scenario];
  const n = sc.items.length;
  const last = n + 3; // draft, n items, in progress, done, hold

  useEffect(() => {
    if (reduced) return;
    const id = setTimeout(
      () => {
        if (step >= last) {
          setScenario((s) => (s + 1) % dict.scenarios.length);
          setStep(0);
        } else setStep(step + 1);
      },
      step === last ? TICK_MS * 2.2 : TICK_MS,
    );
    return () => clearTimeout(id);
  }, [step, last, reduced, dict.scenarios.length]);

  const s = reduced ? last : step;
  const shown = Math.min(Math.max(s, 0), n);
  const active = s >= n + 1;
  const done = s >= n + 2;
  const progress = done ? 100 : active ? 66 : Math.round((shown / n) * 33);
  const status = done ? dict.done : active ? dict.active : dict.draft;

  return (
    <div className="relative w-full max-w-md" aria-hidden>
      {/* stacked sheets behind the card */}
      <div className="absolute inset-x-5 -bottom-2.5 h-full rounded-2xl border border-white/10 bg-white/[0.03]" />
      <div className="absolute inset-x-2.5 -bottom-1.5 h-full rounded-2xl border border-white/10 bg-white/[0.04]" />

      <div
        key={scenario}
        className="showcase-in relative flex flex-col gap-4 cramped:gap-2.5 rounded-2xl border border-white/15 bg-[#14233f] p-5 cramped:p-3.5 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-center gap-3">
          <span className="grid size-11 cramped:size-9 place-items-center rounded-xl bg-[#7FA3FF]/15 text-[#A9C1FF]">
            <Icon name={sc.icon} className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wider text-white/45">{sc.kind}</p>
            <p className="truncate text-base font-semibold text-white">{sc.title}</p>
          </div>
          <span
            className={
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors duration-500 " +
              (done
                ? "bg-[#7FA3FF] text-[#0B1B3F]"
                : active
                  ? "bg-amber-300/90 text-[#33260a]"
                  : "bg-white/10 text-white/70")
            }
          >
            {status}
          </span>
        </div>

        <ul className="flex flex-col gap-2 cramped:gap-1.5">
          {sc.items.map((item, i) => {
            const visible = i < shown;
            return (
              <li
                key={item}
                className={
                  "flex items-center gap-3 rounded-lg bg-white/[0.06] px-3 py-2.5 cramped:py-1.5 text-sm text-white/90 transition-all duration-500 ease-out " +
                  (visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")
                }
              >
                <span className="grid size-7 place-items-center rounded-md bg-white/10 text-white/70">
                  <Icon name={sc.itemIcon} className="size-4" />
                </span>
                <span className="flex-1 truncate">{item}</span>
                <span
                  className={
                    "grid size-5 place-items-center rounded-full bg-[#7FA3FF] text-[#0B1B3F] transition-all duration-500 " +
                    (done ? "scale-100 opacity-100" : "scale-50 opacity-0")
                  }
                >
                  <Icon name="check" className="size-3" />
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#7FA3FF] transition-all duration-700 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-white/50">
            {shown}/{n} {dict.items}
          </p>
        </div>
      </div>
    </div>
  );
}

function Icon({ name, className }: { name: string; className: string }) {
  const paths: Record<string, ReactNode> = {
    plane: (
      <path d="M10.5 13.5 3 11l1-1.6 8 .6 4-5a1.6 1.6 0 0 1 2.6 1.8l-2.6 6.4 2 5.3-1.6 1-3.4-4.7-4 1.3z" />
    ),
    bus: (
      <>
        <rect x="4" y="4" width="16" height="13" rx="2.5" />
        <path d="M4 11h16M7 20v-3M17 20v-3" />
        <circle cx="8" cy="14" r=".6" />
        <circle cx="16" cy="14" r=".6" />
      </>
    ),
    truck: (
      <>
        <path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </>
    ),
    box: <path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2zM4 7.2l8 4.3 8-4.3M12 11.5V21" />,
    user: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
      </>
    ),
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] ?? paths.box}
    </svg>
  );
}
