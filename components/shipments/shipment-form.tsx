"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { GoodsCosts } from "@/components/goods/types";
import { canSeeMoney } from "@/components/travel/types";
import { formatKg } from "@/components/travel/format";
import type { Picked } from "@/components/travel/remote-multi-select";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Quote } from "@/lib/money/types";
import type { Paginated } from "@/lib/pagination";
import { legLabel } from "@/lib/shipments/format";
import type { LegOption, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { AssigneesField } from "./assignees-field";
import { NewCustomer, NewTicket } from "./create-buttons";
import { DeliveryFields, KEEP, type CustomerContacts } from "./delivery-fields";
import { GoodsEditor } from "./goods-editor";
import {
  isValidGoods,
  lacksRate,
  savedRates,
  toGoodsBody,
  toGoodsRows,
  type GoodsRow,
} from "./goods-rows";
import { isValidItem, toItemRows, type Category, type ItemRow } from "./item-rows";
import { ItemsEditor } from "./items-editor";

export function ShipmentForm({
  dict,
  lang,
  shipment,
  onDone,
  onCancel,
  only,
  costs = null,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipment: Shipment | null;
  onDone: () => void;
  /** Outside a dialog, where there is nothing to close. */
  onCancel?: () => void;
  /** Edits one part of an existing shipment. */
  only?: "items" | "goods" | "delivery";
  /** What the shipment's goods cost, for roles that may see it. */
  costs?: GoodsCosts | null;
}) {
  const t = dict.shipments;
  const nameOf = (l: LegOption) => legLabel(l, lang);

  const [customer, setCustomer] = useState({
    id: shipment?.customer.id ?? "",
    name: shipment?.customer.name ?? "",
  });
  const [leg, setLeg] = useState<LegOption | null>(shipment?.leg ?? null);
  const [contacts, setContacts] = useState<CustomerContacts | null>(null);
  const [addressId, setAddressId] = useState(shipment?.delivery.line ? KEEP : "");
  const [phoneId, setPhoneId] = useState(shipment?.delivery.phone ? KEEP : "");
  const [rows, setRows] = useState<ItemRow[]>(() => toItemRows(shipment?.items ?? []));
  const [goods, setGoods] = useState<GoodsRow[]>(() =>
    toGoodsRows(shipment?.goods ?? [], shipment?.goodsCurrency ?? null, costs),
  );
  const [initialRates] = useState(() => savedRates(costs));
  const [rates, setRates] = useState(initialRates);
  const [chosenCurrency, setChosenCurrency] = useState(shipment?.goodsCurrency ?? null);
  const [assigneesTouched, setAssigneesTouched] = useState(false);
  const [assignees, setAssignees] = useState<Picked[]>(() =>
    (shipment?.assignees ?? []).map((a) => ({ id: a.id, label: a.name })),
  );
  const [notes, setNotes] = useState(shipment?.notes ?? "");
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const originalCustomerId = shipment?.customer.id;
  const locked = !!shipment?.priceLocked;
  const session = useSession();
  const seesCosts = session.status === "authenticated" && canSeeMoney(session.session.role);
  const editsGoods = !locked && (!shipment || only === "goods");

  // Goods are sold in what the shipment is priced in; alone in it, in the company's currency.
  const { data: usual } = useApiResource<{ currency: string; baseCurrency: string }>(
    editsGoods
      ? `/shipments/price-currency${customer.id ? `?customerId=${customer.id}` : ""}`
      : null,
    dict.errors,
  );
  const { data: quote } = useApiResource<Quote>(
    editsGoods && shipment ? `/shipments/${shipment.id}/price` : null,
    dict.errors,
  );
  const base = usual?.baseCurrency;
  const priced = shipment
    ? quote && (quote.lines.length || quote.adjustments.length ? quote.currency : base)
    : rows.length
      ? usual?.currency
      : base;
  const goodsCurrency = chosenCurrency ?? priced ?? undefined;

  useEffect(() => {
    authedApi<Paginated<Category>>("/categories?sort=name&limit=100")
      .then((res) => setCategories(res.items))
      .catch((err: unknown) => setError(errorMessage(err, dict.errors)));
  }, [dict.errors]);

  useEffect(() => {
    if (!customer.id) return;
    const controller = new AbortController();
    authedApi<CustomerContacts>(`/customers/${customer.id}`, { signal: controller.signal })
      .then((res) => {
        setContacts(res);
        if (customer.id === originalCustomerId) return;
        setAddressId(res.addresses.find((a) => a.isDefault)?.id ?? "");
        setPhoneId(res.phones.find((p) => p.isDefault)?.id ?? "");
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(err, dict.errors));
      });
    return () => controller.abort();
  }, [customer.id, originalCustomerId, dict.errors]);

  function chooseCustomer(id: string, name: string) {
    setCustomer({ id, name });
    setContacts(null);
    const back = id === originalCustomerId;
    setAddressId(back && shipment?.delivery.line ? KEEP : "");
    setPhoneId(back && shipment?.delivery.phone ? KEEP : "");
  }

  const weight = [...rows, ...goods].reduce((sum, r) => sum + (Number(r.weightKg) || 0), 0);
  // The leg's load already counts this shipment if it rides that leg.
  const counted = shipment && leg?.id === shipment.leg.id && !shipment.archivedAt;
  const total = (leg?.loadKg ?? 0) - (counted ? shipment.weightKg : 0) + weight;
  const over = leg ? total - leg.capacityKg : 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!customer.id || !leg) return setError(t.incomplete);
    if ((!shipment || only === "items") && !rows.every(isValidItem))
      return setError(t.invalidItems);
    const context = goodsCurrency && base && { currency: goodsCurrency, base, rates, initialRates };
    if (editsGoods && goods.length) {
      if (!goods.every(isValidGoods)) return setError(dict.goods.incomplete);
      if (!context) return setError(dict.errors.UNKNOWN);
      if (seesCosts && lacksRate(goods, context)) return setError(dict.errors.RATE_REQUIRED);
    }

    const body = {
      // A paid shipment refuses changes to these, so they are not sent at all.
      ...(!locked && { customerId: customer.id }),
      ticketLegId: leg.id,
      // Leaving a key out keeps the shipment's copy.
      ...(addressId !== KEEP && { addressId: addressId || null }),
      ...(phoneId !== KEEP && { phoneId: phoneId || null }),
      // Sent only when changed here, so an old copy never undoes someone else's change.
      ...(assigneesTouched && { assigneeIds: assignees.map((a) => a.id) }),
      // Notes are written when a shipment is created; editing leaves them alone.
      ...(!shipment && { notes: notes.trim() || null }),
      ...(editsGoods && context && { goods: toGoodsBody(goods, context, seesCosts) }),
      ...(!locked &&
        (!shipment || only === "items") && {
          items: rows.map((r) => ({
            categoryId: r.categoryId,
            description: r.description.trim() || null,
            quantity: Number(r.quantity),
            weightKg: Math.round(Number(r.weightKg) * 100) / 100,
          })),
        }),
    };

    setSubmitting(true);
    try {
      if (shipment) await authedApi(`/shipments/${shipment.id}`, { method: "PATCH", body });
      else await authedApi("/shipments", { body });
      toast.success(dict.master.saved);
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      {error && <Alert>{error}</Alert>}
      {locked && !only && <Alert tone="info">{dict.money.locked}</Alert>}
      {!only && (
        <div className="grid gap-3 sm:grid-cols-2">
          <RemoteSelect<{ id: string; name: string }>
            label={t.customer}
            path="/customers?sort=name"
            value={customer.id}
            selectedLabel={customer.name}
            searchLabel={dict.table.search}
            emptyLabel={dict.table.noResults}
            placeholder={t.chooseCustomer}
            toLabel={(x) => x.name}
            onChange={chooseCustomer}
            disabled={locked}
            action={
              !locked && (
                <NewCustomer
                  dict={dict}
                  lang={lang}
                  onCreated={(c) => chooseCustomer(c.id, c.name)}
                />
              )
            }
          />
          <RemoteSelect<LegOption>
            label={t.flight}
            path="/shipments/leg-options?when=all&sort=departs&order=desc"
            value={leg?.id ?? ""}
            selectedLabel={leg ? nameOf(leg) : undefined}
            searchLabel={dict.table.search}
            emptyLabel={dict.table.noResults}
            placeholder={t.chooseFlight}
            toLabel={nameOf}
            onChange={(id, _label, item) => {
              if (!id) setLeg(null);
              else if (item) setLeg(item);
            }}
            action={<NewTicket dict={dict} lang={lang} onCreated={setLeg} />}
          />
        </div>
      )}
      {leg && !only && (
        <p className="text-sm text-muted">
          {format(t.load, {
            load: formatKg(total, lang),
            capacity: formatKg(leg.capacityKg, lang),
          })}
        </p>
      )}
      {over > 0 && !only && (
        <Alert tone="info">{format(t.overbooked, { over: formatKg(over, lang) })}</Alert>
      )}

      {!only && (
        <AssigneesField
          dict={dict}
          value={assignees}
          onChange={(value) => {
            setAssignees(value);
            setAssigneesTouched(true);
          }}
        />
      )}

      {/* An existing shipment's delivery and items are edited from their own sections. */}
      {(!shipment || only === "delivery") && (
        <DeliveryFields
          dict={dict}
          contacts={contacts}
          current={customer.id === originalCustomerId ? (shipment?.delivery ?? null) : null}
          addressId={addressId}
          phoneId={phoneId}
          onAddress={setAddressId}
          onPhone={setPhoneId}
        />
      )}

      {!locked && (!shipment || only === "items") && (
        <ItemsEditor
          dict={dict}
          lang={lang}
          rows={rows}
          categories={categories}
          onChange={setRows}
          onCategory={(created) =>
            setCategories((all) =>
              [...all, created].sort((a, b) => a.name.localeCompare(b.name, lang)),
            )
          }
        />
      )}

      {editsGoods && (
        <GoodsEditor
          dict={dict}
          lang={lang}
          rows={goods}
          onChange={setGoods}
          currency={goodsCurrency}
          onCurrency={setChosenCurrency}
          base={base}
          rates={rates}
          initialRates={initialRates}
          setRates={setRates}
          seesCosts={seesCosts}
        />
      )}

      {!shipment && (
        <Field label={dict.master.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />
      )}

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            {dict.master.cancel}
          </Button>
        ) : (
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {dict.master.cancel}
            </Button>
          </DialogClose>
        )}
        <Button
          type="submit"
          loading={submitting}
          disabled={!!shipment && customer.id !== originalCustomerId && !contacts}
        >
          {shipment ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
