"use client";

import { useState } from "react";
import { toast } from "sonner";
import { RemoteMultiSelect, type Picked } from "@/components/travel/remote-multi-select";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { legLabel } from "@/lib/shipments/format";
import type { LegOption, ShipmentsDict } from "@/lib/shipments/types";
import { AssigneesField } from "./assignees-field";
import { NewCustomer, NewTicket } from "./create-buttons";
import type { CustomerContacts } from "./delivery-fields";

/** One shipment for each chosen customer on one ticket leg. Items are added to each afterwards. */
export function BulkShipmentsForm({
  dict,
  lang,
  onClose,
  onSaved,
  onCreated,
}: {
  dict: ShipmentsDict;
  lang: string;
  onClose: () => void;
  /** Every one was created: the dialog is done. */
  onSaved: () => void;
  /** Some were created and the dialog stays open for the rest. */
  onCreated: () => void;
}) {
  const t = dict.shipments;
  const [leg, setLeg] = useState<LegOption | null>(null);
  const [customers, setCustomers] = useState<Picked[]>([]);
  const [assignees, setAssignees] = useState<Picked[]>([]);
  const [failures, setFailures] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setError(null);
    if (!leg || customers.length === 0) return setError(t.bulkIncomplete);
    setSubmitting(true);
    const left: Picked[] = [];
    const reasons: string[] = [];
    for (const customer of customers) {
      try {
        // The customer's default address and phone are the delivery, as in the single form.
        const contacts = await authedApi<CustomerContacts>(`/customers/${customer.id}`);
        await authedApi("/shipments", {
          body: {
            customerId: customer.id,
            ticketLegId: leg.id,
            addressId: contacts.addresses.find((a) => a.isDefault)?.id ?? null,
            phoneId: contacts.phones.find((p) => p.isDefault)?.id ?? null,
            assigneeIds: assignees.map((a) => a.id),
          },
        });
      } catch (err) {
        left.push(customer);
        reasons.push(`${customer.label}: ${errorMessage(err, dict.errors)}`);
      }
    }
    setSubmitting(false);
    const made = customers.length - left.length;
    if (made > 0) {
      toast.success(format(t.createdMany, { count: made }));
      onCreated();
    }
    if (left.length === 0) return onSaved();
    // Only the ones that failed stay picked, so trying again cannot create a shipment twice.
    setCustomers(left);
    setFailures(reasons);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.bulkHint}</p>
      {error && <Alert>{error}</Alert>}
      {failures.length > 0 && (
        <Alert>
          <ul className="list-disc ps-4">
            {failures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </Alert>
      )}
      <RemoteSelect<LegOption>
        label={t.flight}
        path="/shipments/leg-options?when=all&sort=departs&order=desc"
        value={leg?.id ?? ""}
        selectedLabel={leg ? legLabel(leg, lang) : undefined}
        searchLabel={dict.table.search}
        emptyLabel={dict.table.noResults}
        placeholder={t.chooseFlight}
        toLabel={(l) => legLabel(l, lang)}
        onChange={(id, _label, item) => {
          if (!id) setLeg(null);
          else if (item) setLeg(item);
        }}
        action={<NewTicket dict={dict} lang={lang} onCreated={setLeg} />}
      />
      <RemoteMultiSelect<{ id: string; name: string }>
        label={t.customers}
        path="/customers?sort=name"
        value={customers}
        searchLabel={dict.table.search}
        emptyLabel={dict.table.noResults}
        placeholder={t.chooseCustomers}
        removeLabel={(name) => format(t.dropCustomer, { name })}
        toLabel={(x) => x.name}
        onChange={setCustomers}
        action={
          <NewCustomer
            dict={dict}
            lang={lang}
            onCreated={(c) => setCustomers((all) => [...all, { id: c.id, label: c.name }])}
          />
        }
      />
      <AssigneesField dict={dict} value={assignees} onChange={setAssignees} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          {dict.master.cancel}
        </Button>
        <Button type="button" loading={submitting} onClick={() => void submit()}>
          {format(t.createMany, { count: customers.length })}
        </Button>
      </div>
    </div>
  );
}
