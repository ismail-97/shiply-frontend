"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Product } from "@/components/goods/types";
import { NewCustomer } from "@/components/shipments/create-buttons";
import { FormFooter } from "@/components/stock/form-footer";
import { CURRENCIES, formatMoney } from "@/components/travel/format";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { OrderRowEditor } from "./order-row-editor";
import {
  emptyRow,
  loadLots,
  problemOf,
  toLines,
  toRows,
  totalOf,
  withCurrency,
  withLots,
  withProduct,
  type OrderRow,
} from "./order-rows";
import type { Order, OrdersDict } from "./types";

interface Props {
  dict: OrdersDict;
  lang: string;
  /** Null for a new one. */
  order: Order | null;
  onDone: () => void;
}

/** A new order, or one nobody paid yet. */
export function OrderForm(props: Props) {
  const { dict, order } = props;
  const [rows, setRows] = useState<OrderRow[] | null>(() => (order ? null : [emptyRow()]));
  const [error, setError] = useState<string | null>(null);
  const { data: settings, error: settingsError } = useApiResource<{ baseCurrency: string }>(
    "/settings",
    dict.errors,
  );

  // A saved order needs to know what is in stock before its quantities can change.
  useEffect(() => {
    if (!order) return;
    let current = true;
    toRows(order)
      .then((loaded) => current && setRows(loaded))
      .catch((err: unknown) => current && setError(errorMessage(err, dict.errors)));
    return () => {
      current = false;
    };
  }, [order, dict.errors]);

  if (error ?? settingsError) return <Alert>{error ?? settingsError}</Alert>;
  if (!rows || !settings) return <Skeleton className="h-60 w-full" />;
  return <Form {...props} initial={rows} base={settings.baseCurrency} />;
}

function Form({
  dict,
  lang,
  order,
  onDone,
  initial,
  base,
}: Props & { initial: OrderRow[]; base: string }) {
  const t = dict.orders;
  const [customer, setCustomer] = useState(order?.customer ?? { id: "", name: "" });
  const [currency, setCurrency] = useState(order?.currency ?? base);
  const [note, setNote] = useState(order?.note ?? "");
  const [rows, setRows] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const set = (key: string, next: (row: OrderRow) => OrderRow) =>
    setRows((all) => all.map((r) => (r.key === key ? next(r) : r)));

  async function pick(key: string, product: Product | undefined) {
    set(key, (r) => withProduct(r, product));
    if (!product) return;
    setError(null);
    try {
      const lots = await loadLots(product.id, order);
      // Another product may have been chosen while these loaded.
      set(key, (r) => (r.productId === product.id ? withLots(r, lots, currency) : r));
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!customer.id) return setError(t.incomplete);
    const problem = rows.map(problemOf).find((p) => p !== null);
    if (problem)
      return setError(
        {
          incomplete: t.incomplete,
          notWhole: dict.errors.QUANTITY_NOT_WHOLE,
          notEnough: dict.errors.STOCK_NOT_ENOUGH,
        }[problem],
      );
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(order ? `/orders/${order.id}` : "/orders", {
        method: order ? "PATCH" : "POST",
        body: {
          customerId: customer.id,
          currency,
          note: note.trim() || null,
          lines: rows.flatMap((r) => toLines(r, currency)),
        },
      });
      toast.success(dict.master.saved);
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <RemoteSelect<{ id: string; name: string }>
        label={dict.shipments.customer}
        path="/customers?sort=name"
        value={customer.id}
        selectedLabel={customer.name}
        searchLabel={dict.table.search}
        emptyLabel={dict.table.noResults}
        placeholder={dict.shipments.chooseCustomer}
        toLabel={(c) => c.name}
        onChange={(id, name) => setCustomer({ id, name })}
        action={
          <NewCustomer
            dict={dict}
            lang={lang}
            onCreated={(c) => setCustomer({ id: c.id, name: c.name })}
          />
        }
      />
      {rows.map((row) => (
        <OrderRowEditor
          key={row.key}
          dict={dict}
          lang={lang}
          row={row}
          currency={currency}
          onChange={(next) => set(row.key, () => next)}
          onPick={(product) => void pick(row.key, product)}
          onRemove={
            rows.length > 1
              ? () => setRows((all) => all.filter((r) => r.key !== row.key))
              : undefined
          }
        />
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setRows((all) => [...all, emptyRow()])}
      >
        {t.addProduct}
      </Button>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={dict.goods.currency}
          value={currency}
          onChange={(e) => {
            const next = e.target.value;
            setCurrency(next);
            setRows((all) => all.map((r) => withCurrency(r, next)));
          }}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Field
          label={dict.money.note}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <p className="flex justify-between gap-3 border-t border-line pt-3 text-sm font-semibold">
        <span>{dict.money.total}</span>
        <span>{formatMoney(totalOf(rows, currency), currency, lang)}</span>
      </p>
      <FormFooter
        dict={dict}
        submit={order ? dict.master.save : dict.master.create}
        loading={submitting}
      />
    </form>
  );
}
