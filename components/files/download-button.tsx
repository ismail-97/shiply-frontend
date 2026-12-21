"use client";

import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

export function DownloadButton({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-accent-soft hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent",
        className,
      )}
    >
      <Download aria-hidden className="size-4" />
    </button>
  );
}
