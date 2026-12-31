"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { RemoveButton } from "@/components/ui/remove-button";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { QuantityForm } from "./quantity-form";
import { StockForm } from "./stock-form";
import { TicketForm } from "./ticket-form";
import type { StockDict, StockLot } from "./types";

/** What can be done with a lot, with the dialogs that do it. */
export function StockActions({
  dict,
  lang,
  lot,
  onChanged,
  onRemoved = onChanged,
}: {
  dict: StockDict;
  lang: string;
  lot: StockLot;
  onChanged: () => void;
  onRemoved?: () => void;
}) {
  const t = dict.stock;
  const [open, setOpen] = useState<"edit" | "arrive" | "lose" | "ticket" | null>(null);
  const done = () => {
    setOpen(null);
    onChanged();
  };
  const ticketLabel = lot.ticket ? t.changeTicket : t.link;
  const title = { edit: t.edit, arrive: t.arrive, lose: t.lose, ticket: ticketLabel };

  async function remove() {
    try {
      await authedApi(`/stock/${lot.id}/archive`, { method: "POST" });
      onRemoved();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {lot.state === "on_way" && (
        <Button size="sm" onClick={() => setOpen("arrive")}>
          {t.arrive}
        </Button>
      )}
      {lot.state === "available" && (
        <Button size="sm" variant="outline" onClick={() => setOpen("lose")}>
          {t.lose}
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => setOpen("edit")}>
        {dict.master.edit}
      </Button>
      <Button size="sm" variant="outline" onClick={() => setOpen("ticket")}>
        {ticketLabel}
      </Button>
      <RemoveButton
        words={dict.master}
        label={t.remove}
        name={lot.product.name}
        onConfirm={() => void remove()}
      />
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={title[open]}
            description={
              open === "arrive" && lot.ticket
                ? `${lot.product.name}. ${t.arriveHint}`
                : lot.product.name
            }
            className="max-h-[90vh] overflow-y-auto"
          >
            {open === "edit" && <StockForm dict={dict} lang={lang} lot={lot} onDone={done} />}
            {open === "ticket" && <TicketForm dict={dict} lang={lang} lot={lot} onDone={done} />}
            {(open === "arrive" || open === "lose") && (
              <QuantityForm dict={dict} lang={lang} lot={lot} kind={open} onDone={done} />
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
