"use client";

import { useState } from "react";
import { canSeeMoney } from "@/components/travel/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useApiResource } from "@/hooks/use-api-resource";
import { useSession } from "@/lib/auth/session";
import type { Quote } from "@/lib/money/types";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { AdjustForm } from "./adjust-form";
import { PaymentForm } from "./payment-form";
import { PaymentsList } from "./payments-list";
import { QuoteCard } from "./quote-card";

/** A shipment's price for staff. Owner and admin also adjust it and handle payments. */
export function PriceSection({
  dict,
  lang,
  shipmentId,
  version,
  onChanged,
}: {
  dict: ShipmentsDict;
  lang: string;
  shipmentId: string;
  version: number;
  onChanged: () => void;
}) {
  const t = dict.money;
  const session = useSession();
  const manages = session.status === "authenticated" && canSeeMoney(session.session.role);
  const [open, setOpen] = useState<"adjust" | "pay" | null>(null);
  const { data: quote, error } = useApiResource<Quote>(
    `/shipments/${shipmentId}/price`,
    dict.errors,
    version,
  );

  if (error) return <Alert>{error}</Alert>;
  if (!quote) return null;
  const done = () => {
    setOpen(null);
    onChanged();
  };
  const payable = quote.total !== null && (quote.balance ?? 0) > 0;

  return (
    <>
      <QuoteCard
        dict={dict}
        lang={lang}
        quote={quote}
        actions={
          manages && (
            <>
              {payable && (
                <Button size="sm" onClick={() => setOpen("pay")}>
                  {t.pay}
                </Button>
              )}
              {!quote.locked && quote.lines.length > 0 && (
                <Button size="sm" variant="outline" onClick={() => setOpen("adjust")}>
                  {t.adjust}
                </Button>
              )}
            </>
          )
        }
      />
      {quote.total === null && manages && (
        <Alert tone="info">
          {quote.lines.some((l) => l.amount === null) ? t.missing : t.chargeMissing}
        </Alert>
      )}
      {manages && (
        <PaymentsList
          dict={dict}
          lang={lang}
          filter={`shipmentId=${shipmentId}`}
          version={version}
          onChanged={onChanged}
        />
      )}

      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent
            title={open === "pay" ? t.pay : t.adjust}
            description={open === "adjust" ? t.adjustHint : undefined}
            className="max-h-[90vh] max-w-lg overflow-y-auto"
          >
            {open === "pay" ? (
              <PaymentForm
                dict={dict}
                lang={lang}
                path={`/shipments/${shipmentId}/payments`}
                currency={quote.currency}
                balance={quote.balance ?? 0}
                onDone={done}
              />
            ) : (
              <AdjustForm dict={dict} shipmentId={shipmentId} quote={quote} onDone={done} />
            )}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
