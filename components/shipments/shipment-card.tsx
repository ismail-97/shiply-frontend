import { formatLocalDay } from "@/lib/dates";
import { ArrowRight, Plane, UserRound, Weight } from "lucide-react";
import { ChatButton } from "@/components/chat/chat-button";
import { formatKg, formatMoney } from "@/components/travel/format";
import { PaymentBadge } from "@/components/ui/badge";
import type { Selection } from "@/hooks/use-selection";
import { format } from "@/lib/i18n/format";
import { CARD_TONE } from "@/lib/shipments/status";
import type { BackendStatus, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { shipmentTitle } from "@/lib/shipments/format";
import { cn } from "@/lib/utils";
import { AssigneeAvatars } from "./assignee-avatars";
import { useTouchDrag } from "./use-touch-drag";

export const DRAG_TYPE = "application/x-shipment";

export function ShipmentCard({
  dict,
  lang,
  shipment: s,
  unread,
  onOpen,
  onMove,
  selection,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipment: Shipment;
  unread?: number;
  onOpen: (shipment: Shipment) => void;
  onMove: (status: BackendStatus) => void;
  /** While set, the card is ticked instead of opened or moved. */
  selection?: Selection;
}) {
  const drag = useTouchDrag({ status: s.status, onDrop: onMove });
  const selected = selection?.ids.has(s.id) ?? false;
  const activate = () => (selection ? selection.set([s.id], !selected) : onOpen(s));
  const { flight } = s.leg;
  const tone = CARD_TONE[s.status];
  const date = formatLocalDay(flight.departsAt, lang);

  return (
    <li
      draggable={!selection}
      onDragStart={(e) => {
        // A finger has its own drag below; the browser's would fight it.
        if (drag.touching.current) return e.preventDefault();
        e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(s));
      }}
      onPointerDown={selection ? undefined : drag.onPointerDown}
      onContextMenu={(e) => drag.touching.current && e.preventDefault()}
      // The button inside is the keyboard way in; this makes the whole card clickable.
      onClick={(e) =>
        !drag.justDragged.current &&
        !(e.target as HTMLElement).closest("select, button, input") &&
        activate()
      }
      className={cn(
        "group relative flex shrink-0 cursor-grab select-none [-webkit-touch-callout:none] flex-col gap-2.5 overflow-hidden rounded-2xl border border-line bg-background p-3 ps-4 text-sm shadow-sm hover:shadow-lg active:cursor-grabbing motion-safe:transition motion-safe:hover:-translate-y-0.5",
        drag.lifted && "opacity-40",
        selection && "cursor-pointer active:cursor-pointer",
        selected && "border-accent ring-2 ring-accent/40",
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-0 start-0 w-1", tone.bar)} />

      <div className="flex items-center justify-between gap-2">
        {selection && (
          <input
            type="checkbox"
            aria-label={format(dict.shipments.selectOne, { name: s.customer.name })}
            className="size-4 shrink-0 accent-accent"
            checked={selected}
            onChange={activate}
          />
        )}
        <button
          type="button"
          data-card-open
          onClick={() => !drag.justDragged.current && activate()}
          className="me-auto min-w-0 truncate rounded text-start font-semibold group-hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
        >
          {s.customer.name}
        </button>
        <span className="flex shrink-0 items-center">
          <PaymentBadge status={s.paymentStatus} label={dict.payment[s.paymentStatus]} />
        </span>
      </div>

      <div className={cn("flex flex-col gap-1 rounded-xl p-2 text-xs", tone.soft)}>
        <p className="flex min-w-0 items-center gap-1.5 font-bold">
          <span className="truncate">{flight.originCity}</span>
          <ArrowRight aria-hidden className="size-3.5 shrink-0 opacity-60 rtl:-scale-x-100" />
          <span className="truncate">{flight.destinationCity}</span>
        </p>
        <p className="flex items-center justify-between gap-2 opacity-80">
          <span className="flex items-center gap-1 font-medium">
            <Plane aria-hidden className="size-3" />
            <span dir="ltr">{flight.flightNumber}</span>
          </span>
          <span className="whitespace-nowrap">{date}</span>
        </p>
      </div>

      <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
        <UserRound aria-hidden className="size-3.5 shrink-0" />
        <span className="truncate capitalize">{s.leg.travelerName}</span>
      </p>

      {/* A line of its own: amounts can be long, and the last line is shared with the assignees. */}
      {s.items.length + s.goods.length > 0 && (
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 border-t border-line pt-2">
          <span className="text-xs text-muted">{dict.money.price}</span>
          {s.price.total === null ? (
            <span className="text-xs text-muted">{dict.money.noPrice}</span>
          ) : (
            <span className="ms-auto min-w-0 font-bold break-words tabular-nums">
              {formatMoney(s.price.total, s.price.currency, lang)}
            </span>
          )}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <span className="flex items-center gap-1 text-xs font-semibold whitespace-nowrap">
          <Weight aria-hidden className="size-3.5 text-muted" />
          {formatKg(s.weightKg, lang)}
        </span>
        <span className="flex items-center gap-2">
          <AssigneeAvatars dict={dict} assignees={s.assignees} />
          <ChatButton
            dict={dict}
            lang={lang}
            targetType="shipment"
            targetId={s.id}
            name={shipmentTitle(s, lang)}
            unread={unread}
          />
        </span>
      </div>
    </li>
  );
}
