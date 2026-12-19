import { cn } from "@/lib/utils";

export const SHIPMENT_STATUSES = [
  "drafted",
  "prepared",
  "onway",
  "arrived",
  "ready",
  "delivered",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
export const PAYMENT_STATUSES = ["unpaid", "partial", "paid"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

// Full class names (not built from strings) so Tailwind can see them.
const STATUS: Record<ShipmentStatus, string> = {
  drafted: "bg-st-drafted-bg text-st-drafted-fg",
  prepared: "bg-st-prepared-bg text-st-prepared-fg",
  onway: "bg-st-onway-bg text-st-onway-fg",
  arrived: "bg-st-arrived-bg text-st-arrived-fg",
  ready: "bg-st-ready-bg text-st-ready-fg",
  delivered: "bg-st-delivered-bg text-st-delivered-fg",
};
const DOT: Record<ShipmentStatus, string> = {
  drafted: "bg-st-drafted",
  prepared: "bg-st-prepared",
  onway: "bg-st-onway",
  arrived: "bg-st-arrived",
  ready: "bg-st-ready",
  delivered: "bg-st-delivered",
};
const PAYMENT: Record<PaymentStatus, string> = {
  unpaid: "border-pay-unpaid-bd bg-pay-unpaid-bg text-pay-unpaid-fg",
  partial: "border-pay-partial-bd bg-pay-partial-bg text-pay-partial-fg",
  paid: "border-pay-paid-bd bg-pay-paid-bg text-pay-paid-fg",
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: ShipmentStatus;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS[status],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[status])} />
      {label}
    </span>
  );
}

export function PaymentBadge({
  status,
  label,
  className,
}: {
  status: PaymentStatus;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-px text-xs font-medium",
        PAYMENT[status],
        className,
      )}
    >
      {label}
    </span>
  );
}
