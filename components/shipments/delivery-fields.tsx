"use client";

import { Select } from "@/components/ui/select";
import type { Delivery, ShipmentsDict } from "@/lib/shipments/types";

/** Leave the shipment's existing copy alone. */
export const KEEP = "keep";

export interface CustomerContacts {
  addresses: { id: string; city: string | null; line: string; isDefault: boolean }[];
  phones: { id: string; number: string; isDefault: boolean }[];
}

export function DeliveryFields({
  dict,
  contacts,
  current,
  addressId,
  phoneId,
  onAddress,
  onPhone,
}: {
  dict: ShipmentsDict;
  contacts: CustomerContacts | null;
  /** What the shipment has now; null for a new one or after changing the customer. */
  current: Delivery | null;
  addressId: string;
  phoneId: string;
  onAddress: (id: string) => void;
  onPhone: (id: string) => void;
}) {
  const t = dict.shipments;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Select label={t.address} value={addressId} onChange={(e) => onAddress(e.target.value)}>
        {current?.line && <option value={KEEP}>{current.line}</option>}
        <option value="">{t.noAddress}</option>
        {contacts?.addresses.map((a) => (
          <option key={a.id} value={a.id}>
            {[a.city, a.line].filter(Boolean).join(", ")}
          </option>
        ))}
      </Select>
      <Select label={t.phone} value={phoneId} onChange={(e) => onPhone(e.target.value)}>
        {current?.phone && <option value={KEEP}>{current.phone}</option>}
        <option value="">{t.noPhone}</option>
        {contacts?.phones.map((p) => (
          <option key={p.id} value={p.id}>
            {p.number}
          </option>
        ))}
      </Select>
    </div>
  );
}
