import type { AddressItem, PhoneItem } from "./types";

export function PhoneList({ phones }: { phones: (PhoneItem & { id: string })[] }) {
  if (phones.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {phones.map((p) => (
        <li key={p.id}>
          <span dir="ltr">{p.number}</span>
          <span className="text-muted">
            {[p.label, p.isWhatsapp ? "WhatsApp" : null].filter(Boolean).map((x) => ` · ${x}`)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function AddressList({ addresses }: { addresses: (AddressItem & { id: string })[] }) {
  if (addresses.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {addresses.map((a) => (
        <li key={a.id}>{[a.label, a.line, a.city, a.countryCode].filter(Boolean).join(", ")}</li>
      ))}
    </ul>
  );
}
