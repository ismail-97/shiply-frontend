"use client";

import { useState } from "react";
import { toast } from "sonner";
import { formatQuantity, perUnit } from "@/components/goods/unit";
import { PaymentForm } from "@/components/money/payment-form";
import { PaymentsList } from "@/components/money/payments-list";
import { formatMoney } from "@/components/travel/format";
import { Button } from "@/components/ui/button";
import { DetailList } from "@/components/ui/detail-list";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RemoveButton } from "@/components/ui/remove-button";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { formatWhen } from "@/lib/shipments/format";
import { OrderBadge } from "./order-badge";
import { OrderForm } from "./order-form";
import { ReturnForm } from "./return-form";
import { sourceName, type Order, type OrdersDict } from "./types";

/** One order with its goods, returns and payments, and everything that can be done with it. */
export function OrderDetail({
  dict,
  lang,
  row,
  onChanged,
}: {
  dict: OrdersDict;
  lang: string;
  /** As the list has it. A filtered list drops an order whose status changed, so it is loaded again. */
  row: Order;
  onChanged: () => void;
}) {
  const t = dict.orders;
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<"pay" | "refund" | "edit" | "return" | "cancel" | null>(null);
  const { data } = useApiResource<Order>(`/orders/${row.id}`, dict.errors, version);
  const order = data ?? row;
  const money = (minor: number) => formatMoney(minor, order.currency, lang);
  const changed = () => {
    setOpen(null);
    setVersion((v) => v + 1);
    onChanged();
  };
  const titles = {
    pay: dict.money.pay,
    refund: t.refund,
    edit: t.edit,
    return: t.return,
    cancel: t.cancelOrder,
  };
  const hints = {
    pay: undefined,
    refund: t.refundHint,
    edit: undefined,
    return: t.returnHint,
    cancel: t.cancelHint,
  };

  async function removeReturn(id: string) {
    try {
      await authedApi(`/orders/${order.id}/returns/${id}/archive`, { method: "POST" });
      changed();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {order.balance > 0 && (
          <Button size="sm" onClick={() => setOpen("pay")}>
            {dict.money.pay}
          </Button>
        )}
        {order.balance < 0 && (
          <Button size="sm" onClick={() => setOpen("refund")}>
            {t.refund}
          </Button>
        )}
        {order.editable && (
          <Button size="sm" variant="outline" onClick={() => setOpen("edit")}>
            {dict.master.edit}
          </Button>
        )}
        {order.status !== "cancelled" && (
          <>
            <Button size="sm" variant="outline" onClick={() => setOpen("return")}>
              {t.return}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOpen("cancel")}>
              {t.cancelOrder}
            </Button>
          </>
        )}
      </div>

      <DetailList
        items={[
          {
            label: dict.stock.state,
            value: <OrderBadge dict={dict} status={order.status} />,
          },
          { label: dict.shipments.customer, value: order.customer.name },
          { label: dict.money.date, value: formatWhen(order.createdAt, lang) },
          { label: dict.money.by, value: order.createdBy },
          { label: dict.money.note, value: order.note },
        ]}
      />

      <section
        aria-label={dict.goods.title}
        className="rounded-xl border border-line bg-background p-4 text-sm"
      >
        <h2 className="font-semibold">{dict.goods.title}</h2>
        <ul className="divide-y divide-line">
          {order.lines.map((l) => (
            <li key={l.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0 break-words">
                <span className="font-medium">{l.product.name}</span>
                <span className="block text-xs text-muted">
                  {formatQuantity(l.quantity, l.unit, lang)} · {money(l.price)}{" "}
                  {perUnit(dict.money, l.unit)}
                </span>
                <span className="block text-xs text-muted">{sourceName(l.ticket, dict, lang)}</span>
                {l.returned > 0 && (
                  <span className="block text-xs">
                    {format(t.returned, { quantity: formatQuantity(l.returned, l.unit, lang) })}
                  </span>
                )}
              </span>
              <span className="shrink-0">{money(l.amount)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
          {[
            { label: dict.money.total, value: order.total },
            { label: dict.money.paid, value: order.paid },
            order.balance < 0
              ? { label: t.toGiveBack, value: -order.balance }
              : { label: dict.money.balance, value: order.balance },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted">{label}</dt>
              <dd className="font-semibold">{money(value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {order.returns.length > 0 && (
        <section
          aria-label={t.returns}
          className="rounded-xl border border-line bg-background p-4 text-sm"
        >
          <h2 className="font-semibold">{t.returns}</h2>
          <ul className="divide-y divide-line">
            {order.returns.map((r) => {
              const name = `${r.productName} · ${formatQuantity(r.quantity, r.unit, lang)}`;
              return (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="font-medium">{name}</p>
                    <p className="text-xs break-words text-muted">
                      {[
                        r.outcome === "stock"
                          ? t.backToStock
                          : format(t.lost, { reason: dict.stock[r.outcome] }),
                        r.note,
                        r.createdBy,
                        formatWhen(r.createdAt, lang),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <RemoveButton
                    words={dict.master}
                    label={t.removeReturn}
                    name={name}
                    onConfirm={() => void removeReturn(r.id)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <PaymentsList
        dict={dict}
        lang={lang}
        filter={`orderId=${order.id}`}
        version={version}
        onChanged={changed}
      />

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={titles[open]}
            description={hints[open]}
            className="max-h-[90vh] max-w-lg overflow-y-auto"
          >
            {open === "edit" ? (
              <OrderForm dict={dict} lang={lang} order={order} onDone={changed} />
            ) : open === "return" || open === "cancel" ? (
              <ReturnForm
                dict={dict}
                lang={lang}
                order={order}
                all={open === "cancel"}
                onDone={changed}
              />
            ) : (
              <PaymentForm
                dict={dict}
                lang={lang}
                path={`/orders/${order.id}/${open === "pay" ? "payments" : "refunds"}`}
                currency={order.currency}
                balance={Math.abs(order.balance)}
                words={
                  open === "refund"
                    ? {
                        balance: t.toGiveBack,
                        all: t.refundAll,
                        submit: t.refund,
                        done: t.refundRecorded,
                      }
                    : undefined
                }
                onDone={changed}
              />
            )}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
