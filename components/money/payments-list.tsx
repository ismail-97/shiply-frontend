"use client";

import { formatLocalDay } from "@/lib/dates";
import { useState, type FormEvent } from "react";
import { Attachments } from "@/components/files/attachments";
import { formatMoney } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Payment } from "@/lib/money/types";
import type { Paginated } from "@/lib/pagination";
import type { ShipmentsDict } from "@/lib/shipments/types";

export function PaymentsList({
  dict,
  lang,
  filter,
  version,
  onChanged,
}: {
  dict: ShipmentsDict;
  lang: string;
  /** Whose they are, e.g. "shipmentId=<id>". */
  filter: string;
  version: number;
  onChanged: () => void;
}) {
  const t = dict.money;
  const [voiding, setVoiding] = useState<Payment | null>(null);
  const [filesOf, setFilesOf] = useState<Payment | null>(null);
  const { data, error } = useApiResource<Paginated<Payment>>(
    `/payments?${filter}&limit=100`,
    dict.errors,
    version,
  );
  const money = (minor: number, currency: string) => formatMoney(minor, currency, lang);

  return (
    <section className="rounded-xl border border-line bg-background p-4 text-sm">
      <h2 className="mb-2 font-semibold">{t.payments}</h2>
      {error && <Alert>{error}</Alert>}
      {data?.items.length === 0 && <p className="text-muted">{t.noPayments}</p>}
      <ul className="divide-y divide-line">
        {data?.items.map((p) => (
          <li key={p.id} className="flex items-start justify-between gap-3 py-2">
            <div className={p.voided ? "text-muted" : undefined}>
              <p className={p.voided ? "line-through" : "font-medium"}>
                {p.kind === "refund" && `${t.refund}: `}
                {money(p.amount, p.currency)}
              </p>
              <p className="text-xs text-muted">
                {[
                  formatLocalDay(p.paidOn, lang),
                  p.createdBy,
                  p.currency !== p.invoiceCurrency &&
                    format(t.settles, { amount: money(p.invoiceAmount, p.invoiceCurrency) }),
                  p.note,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {p.voided && (
                <p className="text-xs">
                  {format(t.voided, { name: p.voided.by, reason: p.voided.reason })}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="ghost" onClick={() => setFilesOf(p)}>
                {dict.files.title}
              </Button>
              {!p.voided && (
                <Button size="sm" variant="outline" onClick={() => setVoiding(p)}>
                  {t.void}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={filesOf !== null} onOpenChange={(o) => !o && setFilesOf(null)}>
        {filesOf && (
          <DialogContent
            title={money(filesOf.amount, filesOf.currency)}
            className="max-h-[90vh] max-w-lg overflow-y-auto"
          >
            <Attachments dict={dict} lang={lang} targetType="payment" targetId={filesOf.id} />
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={voiding !== null} onOpenChange={(o) => !o && setVoiding(null)}>
        {voiding && (
          <DialogContent title={t.voidTitle} description={t.voidHint}>
            <VoidForm
              dict={dict}
              id={voiding.id}
              onDone={() => {
                setVoiding(null);
                onChanged();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

function VoidForm({ dict, id, onDone }: { dict: ShipmentsDict; id: string; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return setError(dict.validation.required);
    setSubmitting(true);
    try {
      await authedApi(`/payments/${id}/void`, { body: { reason: reason.trim() } });
      onDone();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <Field
        label={dict.money.voidReason}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" variant="danger" loading={submitting}>
          {dict.money.void}
        </Button>
      </div>
    </form>
  );
}
