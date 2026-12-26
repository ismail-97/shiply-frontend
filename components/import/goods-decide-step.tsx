"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { emptyItem } from "@/components/shipments/item-rows";
import { formatMoney, minorFactor } from "@/components/travel/format";
import { RemoteSelect } from "@/components/travel/remote-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { legLabel } from "@/lib/shipments/format";
import type { LegOption } from "@/lib/shipments/types";
import { findShipment, type Adjustment, type GoodsDraft } from "./goods-create";
import type { Named } from "./lookup";
import { ActionBar, Choice, Question } from "./shared";
import { withFileMessages } from "./files";
import { authorsOf, SenderQuestion } from "./senders";
import type { GoodsDict, Source, Member, Senders } from "./types";

const KINDS = ["kg", "unit", "fee", "discount", "ignore"] as const;

/** Everything that only the person can decide. Nothing has a default: each needs an answer. */
export function GoodsDecideStep({
  dict,
  lang,
  source,
  names,
  customers,
  currency,
  members,
  onBack,
  onDone,
}: {
  dict: GoodsDict;
  lang: string;
  source: Source;
  /** Who the customer could be, as the export names them. */
  names: string[];
  customers: Named[];
  /** What a shipment is priced in when the chat names no amount. */
  currency: string;
  members: Member[];
  onBack: () => void;
  onDone: (draft: GoodsDraft) => void;
}) {
  const t = dict.importer;
  const g = t.goods;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [other, setOther] = useState({ id: "", name: "" });
  const [leg, setLeg] = useState<LegOption | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [senders, setSenders] = useState<Senders>({});
  const authors = authorsOf([
    ...source.messages,
    ...source.files.flatMap((f) => (f.author ? [{ author: f.author }] : [])),
  ]);
  const [busy, setBusy] = useState(false);
  const set = (key: string) => (value: string) => {
    setError(null);
    setAnswers((a) => ({ ...a, [key]: value }));
  };

  const info = source.shipment;
  const contact = source.contacts[0];
  const money = (amount: number, code: string) =>
    formatMoney(Math.round(amount * minorFactor(code)), code, lang);
  const nameOf = (l: LegOption) => legLabel(l, lang);
  const required = [
    "customer",
    ...(contact ? ["phone"] : []),
    ...info.charges.map((_, i) => `amount${i}`),
  ];

  async function next() {
    setError(null);
    const open =
      required.filter((key) => !answers[key]).length + authors.filter((a) => !senders[a]).length;
    if (open) return setError(format(t.unanswered, { count: open }));
    if (answers.customer === "other" && !other.id) return setError(g.customerQuestion);
    if (!leg) return setError(g.needFlight);
    const kindOf = (i: number) => answers[`amount${i}`];
    const rates = info.charges.filter((_, i) => kindOf(i) === "kg" || kindOf(i) === "unit");
    if (rates.length > 1) return setError(g.oneRate);

    const existing =
      answers.customer === "other"
        ? other
        : (customers.find((c) => c.id === answers.customer) ?? null);
    const rate = rates[0];
    const priced = rate?.currency ?? info.charges[0]?.currency ?? currency;
    const adjustments = info.charges.flatMap((charge, i): Adjustment[] => {
      const kind = kindOf(i);
      if (kind !== "fee" && kind !== "discount") return [];
      const amount = charge.amount * (charge.pieces ?? charge.weightKg ?? 1);
      const signed = kind === "discount" ? -amount : amount;
      const same = charge.currency === priced;
      return [
        {
          key: `fee${i}`,
          label: charge.line.slice(0, 100),
          amount: same ? String(Math.round(signed * 100) / 100) : "",
          written: same ? "" : money(signed, charge.currency),
        },
      ];
    });

    setBusy(true);
    try {
      const files = source.files.map((f) => ({ ...f, destination: "files" as const }));
      onDone({
        customerId: existing?.id ?? null,
        customerName: existing?.name ?? answers.customer.slice("new:".length),
        phone: answers.phone === "yes" ? contact.phone : "",
        legId: leg.id,
        legLabel: nameOf(leg),
        shipmentId: existing ? await findShipment(existing.id, leg.id) : null,
        items: [
          {
            ...emptyItem(),
            quantity: String(info.pieces ?? 1),
            weightKg: info.weightKg === null ? "" : String(info.weightKg),
          },
        ],
        currency: priced,
        rate: rate ? String(rate.amount) : "",
        unit: rate && kindOf(info.charges.indexOf(rate)) === "unit" ? "unit" : "kg",
        adjustments,
        senders,
        files,
        messages: withFileMessages(
          source.messages.map((m, i) => ({ ...m, key: `message${i}` })),
          files,
        ),
      });
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setBusy(false);
    }
  }

  const labels = {
    kg: g.asKg,
    unit: g.asUnit,
    fee: g.asFee,
    discount: g.asDiscount,
    ignore: t.ignore,
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.decideHint}</p>

      <Question title={g.customerQuestion}>
        <Choice
          name="customer"
          value={answers.customer}
          onChange={set("customer")}
          options={[
            ...customers.map((c): [string, ReactNode] => [
              c.id,
              format(t.existing, { name: c.name }),
            ]),
            ...names.map((n): [string, ReactNode] => [`new:${n}`, format(t.newOne, { name: n })]),
            ["other", g.anotherSaved],
          ]}
        />
        {answers.customer === "other" && (
          <RemoteSelect<Named>
            label={dict.shipments.customer}
            path="/customers?sort=name"
            value={other.id}
            selectedLabel={other.name}
            searchLabel={dict.table.search}
            emptyLabel={dict.table.noResults}
            placeholder={dict.shipments.chooseCustomer}
            toLabel={(c) => c.name}
            onChange={(id, name) => setOther({ id, name })}
          />
        )}
        {contact && (
          <>
            <p className="text-sm">
              {format(g.phoneQuestion, { name: contact.name })}{" "}
              <span dir="ltr">{contact.phone}</span>
            </p>
            <Choice
              name="phone"
              value={answers.phone}
              onChange={set("phone")}
              options={[
                ["yes", t.yes],
                ["no", t.no],
              ]}
            />
          </>
        )}
      </Question>

      <Question title={g.flightQuestion}>
        <RemoteSelect<LegOption>
          label={dict.shipments.flight}
          path="/shipments/leg-options?when=all&sort=departs&order=desc"
          value={leg?.id ?? ""}
          selectedLabel={leg ? nameOf(leg) : undefined}
          searchLabel={dict.table.search}
          emptyLabel={dict.table.noResults}
          placeholder={g.chooseFlight}
          toLabel={nameOf}
          onChange={(id, _label, item) => {
            setError(null);
            if (!id) setLeg(null);
            else if (item) setLeg(item);
          }}
        />
        <p className="text-xs text-muted">
          {g.flightMissing}{" "}
          <Link href={`/${lang}/tickets`} className="text-accent-text underline">
            {t.openTickets}
          </Link>
        </p>
      </Question>

      {info.charges.length > 0 && (
        <Question title={g.moneyQuestion}>
          {info.statedTotal && (
            <p className="text-sm">
              {format(g.stated, {
                total: money(info.statedTotal.amount, info.statedTotal.currency),
              })}
            </p>
          )}
          <ul className="divide-y divide-line">
            {info.charges.map((c, i) => (
              <li key={i} className="flex flex-col gap-2 py-3 first:pt-0">
                <p dir="auto" className="text-sm font-medium">
                  {c.line}
                </p>
                <p className="text-xs text-muted">{c.author}</p>
                <Choice
                  name={`amount${i}`}
                  value={answers[`amount${i}`]}
                  onChange={set(`amount${i}`)}
                  options={KINDS.map((k): [string, ReactNode] => [k, labels[k]])}
                />
              </li>
            ))}
          </ul>
        </Question>
      )}

      <SenderQuestion
        dict={dict}
        authors={authors}
        members={members}
        value={senders}
        onChange={(author, userId) => {
          setError(null);
          setSenders((s) => ({ ...s, [author]: userId }));
        }}
      />

      {error && <Alert>{error}</Alert>}
      <ActionBar>
        <Button variant="outline" onClick={onBack}>
          {t.startOver}
        </Button>
        <Button loading={busy} onClick={() => void next()}>
          {t.toPreview}
        </Button>
      </ActionBar>
    </div>
  );
}
