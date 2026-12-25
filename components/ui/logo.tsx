import { cn } from "@/lib/utils";

/** The mark: a W drawn as one wave. The tile's colour comes from the caller. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-lg text-white", className)}
    >
      <svg viewBox="0 0 32 32" className="size-[22px]" fill="none">
        <path
          d="M4.5 9C7.2 9 8.2 23 11 23C13.8 23 13.3 13 16 13C18.7 13 18.2 23 21 23C23.8 23 24.8 9 27.5 9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
