"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { flightLine } from "@/lib/shipments/format";
import { FormFooter } from "./form-footer";
import { LegSelect } from "./leg-select";
import type { StockDict, StockLeg, StockLot } from "./types";

/** Says which ticket a lot came on. Its earlier sales and losses follow it in the reports. */
export function TicketForm({
  dict,
  lang,
  lot,
  onDone,
}: {
  dict: StockDict;
  lang: string;
  lot: StockLot;
  onDone: () => void;
}) {
  const t = dict.stock;
  const { ticket } = lot;
  const [leg, setLeg] = useState<StockLeg | null>(
    ticket && {
      id: ticket.legId,
      name: `${ticket.travelerName} · ${flightLine(ticket.flight, lang)}`,
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authedApi(`/stock/${lot.id}/ticket`, {
        method: "PUT",
        body: { ticketLegId: leg?.id ?? null },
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
      <LegSelect
        dict={dict}
        lang={lang}
        leg={leg}
        hint={leg ? t.linkHint : t.unlinkHint}
        onChange={setLeg}
      />
      <FormFooter
        dict={dict}
        submit={dict.master.save}
        loading={submitting}
        disabled={(leg?.id ?? null) === (ticket?.legId ?? null)}
      />
    </form>
  );
}
