"use client";

import { useId, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Labels for the password visibility toggle. Providing them turns the field into a password field. */
  toggle?: { show: string; hide: string };
};

export function Field({
  label,
  error,
  hint,
  toggle,
  type = "text",
  className = "",
  ...rest
}: Props) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={toggle ? (revealed ? "text" : "password") : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={
            "h-10 w-full rounded-lg border bg-transparent px-3 text-sm outline-none transition-colors " +
            "placeholder:text-black/40 focus:border-accent focus:ring-2 focus:ring-accent/25 dark:placeholder:text-white/40 " +
            (toggle ? "pe-11 " : "") +
            (error ? "border-red-500 " : "border-black/15 dark:border-white/20 ") +
            className
          }
          {...rest}
        />
        {toggle && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            aria-label={revealed ? toggle.hide : toggle.show}
            aria-pressed={revealed}
            className="absolute inset-y-0 end-1.5 my-auto grid size-8 place-items-center rounded-md text-black/55 hover:bg-black/5 hover:text-foreground"
          >
            {revealed ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-black/60 dark:text-white/60">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  className: "size-5",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Eye() {
  return (
    <svg {...iconProps}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg {...iconProps}>
      <path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M3 3l18 18" />
    </svg>
  );
}
