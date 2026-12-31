import { PaymentBadge } from "@/components/ui/badge";
import type { OrdersDict, OrderStatus } from "./types";

export function OrderBadge({ dict, status }: { dict: OrdersDict; status: OrderStatus }) {
  if (status !== "cancelled") return <PaymentBadge status={status} label={dict.payment[status]} />;
  return (
    <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-px text-xs font-medium text-muted">
      {dict.orders.cancelled}
    </span>
  );
}
