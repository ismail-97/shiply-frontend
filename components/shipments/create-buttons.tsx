"use client";

import { CustomerForm, type Customer } from "@/components/master/customer-form";
import { canEditMasterData } from "@/components/master/types";
import { TicketForm } from "@/components/travel/ticket-form";
import { CreateButton } from "@/components/ui/create-button";
import { useSession } from "@/lib/auth/session";
import type { LegOption, ShipmentsDict } from "@/lib/shipments/types";

/** Whether this person may add customers, travelers, categories and products. */
export function useCanCreate(): boolean {
  const session = useSession();
  return session.status === "authenticated" && canEditMasterData(session.session.role);
}

export function NewCustomer({
  dict,
  lang,
  onCreated,
}: {
  dict: ShipmentsDict;
  lang: string;
  onCreated: (customer: Customer) => void;
}) {
  if (!useCanCreate()) return null;
  return (
    <CreateButton label={dict.customers.new} wide>
      {(close) => (
        <CustomerForm
          dict={dict}
          lang={lang}
          customer={null}
          onDone={(customer) => {
            onCreated(customer);
            close();
          }}
        />
      )}
    </CreateButton>
  );
}

/** A shipment rides on a traveler's ticket, so a new traveler comes with one. */
export function NewTicket({
  dict,
  lang,
  onCreated,
}: {
  dict: ShipmentsDict;
  lang: string;
  /** The first flight of the ticket. */
  onCreated: (leg: LegOption) => void;
}) {
  return (
    <CreateButton label={dict.shipments.newTraveler} wide>
      {(close) => (
        <TicketForm
          dict={dict}
          lang={lang}
          ticket={null}
          onDone={({ traveler, legs: [leg] }) => {
            onCreated({
              id: leg.id,
              travelerName: traveler.name,
              flight: leg.flight,
              capacityKg: leg.capacityKg,
              loadKg: leg.loadKg,
            });
            close();
          }}
        />
      )}
    </CreateButton>
  );
}
