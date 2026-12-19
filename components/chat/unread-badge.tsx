import { MessageCircle } from "lucide-react";
import { format } from "@/lib/i18n/format";

export function UnreadBadge({ count, label }: { count: number | undefined; label: string }) {
  if (!count) return null;
  return (
    <span
      title={format(label, { count })}
      aria-label={format(label, { count })}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums"
    >
      <MessageCircle aria-hidden className="size-3" />
      {count > 99 ? "99+" : count}
    </span>
  );
}
