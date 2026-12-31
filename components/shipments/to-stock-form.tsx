"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { isQuantity, quantityStep, toQuantity } from "@/components/goods/unit";
import { FormFooter } from "@/components/stock/form-footer";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { Shipment, ShipmentGoods, ShipmentsDict } from "@/lib/shipments/types";

const HERE: Shipment["status"][] = ["arrived", "ready_to_deliver", "delivered"];

/** Moves goods nobody has bought out of a shipment, all of a line or part of it. */
export function ToStockForm({
  dict,
  shipment,
  line,
  hasCost,
  onDone,
}: {
  dict: ShipmentsDict;
  shipment: Shipment;
  line: ShipmentGoods;
  hasCost: boolean;
  onDone: (shipmentArchived: boolean) => void;
}) {
  const t = dict.goods;
  const [text, setText] = useState(String(line.quantity));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const quantity = toQuantity(text);
  // One with costs still to be charged stays; the server decides.
  const all =
    quantity === line.quantity && shipment.goods.length === 1 && shipment.items.length === 0;

  if (shipment.priceLocked) return <Alert tone="info">{t.toStockPaid}</Alert>;
  if (!hasCost) return <Alert tone="info">{dict.errors.GOODS_COST_MISSING}</Alert>;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isQuantity(text, line.unit))
      return setError(line.unit === "unit" ? dict.errors.QUANTITY_NOT_WHOLE : t.invalid);
    if (quantity > line.quantity) return setError(dict.errors.GOODS_NOT_ENOUGH);
    setError(null);
    setSubmitting(true);
    try {
      const { shipmentArchived } = await authedApi<{ shipmentArchived: boolean }>(
        `/shipments/${shipment.id}/goods/${line.id}/to-stock`,
        { body: { quantity } },
      );
      toast.success(t.toStockDone);
      onDone(shipmentArchived);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-muted">
        {t.toStockHint} {HERE.includes(shipment.status) ? t.toStockArrived : t.toStockComing}
      </p>
      <Field
        label={line.unit === "kg" ? t.quantityKg : dict.shipments.quantity}
        type="number"
        min="0"
        max={line.quantity}
        step={quantityStep(line.unit)}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {all && <Alert tone="info">{t.toStockAll}</Alert>}
      <FormFooter dict={dict} submit={t.toStock} loading={submitting} />
    </form>
  );
}
