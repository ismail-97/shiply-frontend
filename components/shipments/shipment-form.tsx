"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { formatKg } from "@/components/travel/format";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { flightLine } from "@/lib/shipments/format";
import type { LegOption, Shipment, ShipmentsDict } from "@/lib/shipments/types";
import { DeliveryFields, KEEP, type CustomerContacts } from "./delivery-fields";
import { isValidItem, toItemRows, type Category, type ItemRow } from "./item-rows";
import { ItemsEditor } from "./items-editor";

export function ShipmentForm({
  dict,
  lang,
  shipment,
  onDone,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipment: Shipment | null;
  onDone: () => void;
}) {
  const t = dict.shipments;
  const legLabel = (l: LegOption) => `${flightLine(l.flight, lang)} · ${l.travelerName}`;

  const [customer, setCustomer] = useState({
    id: shipment?.customer.id ?? "",
    name: shipment?.customer.name ?? "",
  });
  const [leg, setLeg] = useState<LegOption | null>(shipment?.leg ?? null);
  const [contacts, setContacts] = useState<CustomerContacts | null>(null);
  const [addressId, setAddressId] = useState(shipment?.delivery.line ? KEEP : "");
  const [phoneId, setPhoneId] = useState(shipment?.delivery.phone ? KEEP : "");
  const [rows, setRows] = useState<ItemRow[]>(() => toItemRows(shipment?.items ?? []));
  const [notes, setNotes] = useState(shipment?.notes ?? "");
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const originalCustomerId = shipment?.customer.id;
  const locked = !!shipment?.priceLocked;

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

  const weight = rows.reduce((sum, r) => sum + (Number(r.weightKg) || 0), 0);
  // The leg's load already counts this shipment if it rides that leg.
  const counted = shipment && leg?.id === shipment.leg.id && !shipment.archivedAt;
  const total = (leg?.loadKg ?? 0) - (counted ? shipment.weightKg : 0) + weight;
  const over = leg ? total - leg.capacityKg : 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!customer.id || !leg) return setError(t.incomplete);
    if (!rows.every(isValidItem)) return setError(t.invalidItems);

    const body = {
      // A paid shipment refuses changes to these, so they are not sent at all.
      ...(!locked && { customerId: customer.id }),
      ticketLegId: leg.id,
      // Leaving a key out keeps the shipment's copy.
      ...(addressId !== KEEP && { addressId: addressId || null }),
      ...(phoneId !== KEEP && { phoneId: phoneId || null }),
      notes: notes.trim() || null,
      ...(!locked && {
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
      {locked && <Alert tone="info">{dict.money.locked}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        <RemoteSelect<{ id: string; name: string }>
          label={t.customer}
          path="/customers?sort=name"
          value={customer.id}
          selectedLabel={customer.name}
          searchLabel={dict.table.search}
          placeholder={t.chooseCustomer}
          toLabel={(x) => x.name}
          onChange={chooseCustomer}
          disabled={locked}
        />
        <RemoteSelect<LegOption>
          label={t.flight}
          path="/shipments/leg-options?when=upcoming"
          value={leg?.id ?? ""}
          selectedLabel={leg ? legLabel(leg) : undefined}
          searchLabel={dict.table.search}
          placeholder={t.chooseFlight}
          toLabel={legLabel}
          onChange={(id, _label, item) => {
            if (!id) setLeg(null);
            else if (item) setLeg(item);
          }}
        />
      </div>
      {leg && (
        <p className="text-sm text-muted">
          {format(t.load, {
            load: formatKg(total, lang),
            capacity: formatKg(leg.capacityKg, lang),
          })}
        </p>
      )}
      {over > 0 && (
        <Alert tone="info">{format(t.overbooked, { over: formatKg(over, lang) })}</Alert>
      )}

      <DeliveryFields
        dict={dict}
        contacts={contacts}
        current={customer.id === originalCustomerId ? (shipment?.delivery ?? null) : null}
        addressId={addressId}
        phoneId={phoneId}
        onAddress={setAddressId}
        onPhone={setPhoneId}
      />

      {!locked && (
        <ItemsEditor dict={dict} rows={rows} categories={categories} onChange={setRows} />
      )}

      <Field label={dict.master.notes} value={notes} onChange={(e) => setNotes(e.target.value)} />

      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {shipment ? dict.master.save : dict.master.create}
        </Button>
      </div>
    </form>
  );
}
