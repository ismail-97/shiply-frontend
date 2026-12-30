"use client";

import { RemoveButton } from "@/components/ui/remove-button";
import { useRef, useState } from "react";
import { isValidItem, type Category } from "@/components/shipments/item-rows";
import { ItemsEditor } from "@/components/shipments/items-editor";
import { CURRENCIES, formatMoney, minorFactor } from "@/components/travel/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { PriceUnit } from "@/lib/money/types";
import {
  createShipment,
  type Adjustment,
  type GoodsDraft,
  type GoodsProgress,
  type GoodsStep,
} from "./goods-create";
import { ActionBar, ChatReview, FilesReview, Question } from "./shared";
import { authorsOf, SenderQuestion } from "./senders";
import type { GoodsDict, Source, Member } from "./types";

/** The last look: everything that will be created, editable. Nothing is saved before "Create". */
export function GoodsPreviewStep({
  dict,
  lang,
  initial,
  info,
  categories: loaded,
  members,
  onBack,
  onBusy,
  onCreated,
}: {
  dict: GoodsDict;
  lang: string;
  initial: GoodsDraft;
  info: Source["shipment"];
  categories: Category[];
  members: Member[];
  onBack: () => void;
  onBusy: (busy: boolean) => void;
  onCreated: () => void;
}) {
  const t = dict.importer;
  const g = t.goods;
  const [draft, setDraft] = useState(initial);
  const [added, setAdded] = useState<Category[]>([]);
  const categories = [...loaded, ...added];
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<GoodsStep | null>(null);
  // Going back after a failure would forget what already exists, so it is blocked then.
  const [started, setStarted] = useState(false);
  const progress = useRef<GoodsProgress>({ files: [], chatFiles: {} });

  const update = (patch: Partial<GoodsDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setFee = (key: string, patch: Partial<Adjustment>) =>
    setDraft((d) => ({
      ...d,
      adjustments: d.adjustments.map((a) => (a.key === key ? { ...a, ...patch } : a)),
    }));
  const addFee = (label: string, amount: string) =>
    update({
      adjustments: [...draft.adjustments, { key: crypto.randomUUID(), label, amount, written: "" }],
    });

  const factor = minorFactor(draft.currency);
  const minor = (value: string) => Math.round((Number(value) || 0) * factor);
  const money = (amount: number, code = draft.currency) => formatMoney(amount, code, lang);

  // The same sum the server makes, line by line.
  const total =
    draft.items.reduce(
      (sum, i) =>
        sum +
        Math.round(
          minor(draft.rate) * (Number(draft.unit === "kg" ? i.weightKg : i.quantity) || 0),
        ),
      0,
    ) + draft.adjustments.reduce((sum, a) => sum + minor(a.amount), 0);
  const stated =
    info.statedTotal?.currency === draft.currency
      ? Math.round(info.statedTotal.amount * factor)
      : null;

  function problem(): string | null {
    if (!draft.customerName.trim()) return g.customerQuestion;
    if (draft.shipmentId) return null;
    if (!draft.items.length || !draft.items.every(isValidItem)) return g.needItems;
    if (draft.adjustments.some((a) => !a.label.trim() || !Number(a.amount))) return g.needFee;
    return null;
  }

  async function create() {
    const found = problem();
    setError(found);
    if (found) return;
    let at: GoodsStep = "customer";
    const onStep = (next: GoodsStep) => {
      at = next;
      setStep(next);
    };
    setStarted(true);
    onBusy(true);
    try {
      await createShipment(draft, factor, progress.current, onStep, dict.files.uploadFailed);
      onCreated();
    } catch (err) {
      const reason =
        err instanceof Error && err.message === dict.files.uploadFailed
          ? err.message
          : errorMessage(err, dict.errors);
      setError(format(t.failed, { step: g.steps[at], reason }));
      setStep(null);
      onBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.previewHint}</p>

      <Question title={dict.shipments.customer}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={dict.shipments.customer}
            dir="auto"
            disabled={!!initial.customerId}
            value={draft.customerName}
            onChange={(e) => update({ customerName: e.target.value })}
          />
          {!initial.customerId && (
            <Field
              label={t.phone}
              dir="ltr"
              value={draft.phone}
              onChange={(e) => update({ phone: e.target.value })}
            />
          )}
        </div>
        <p className="text-sm text-muted">{draft.legLabel}</p>
      </Question>

      {draft.shipmentId ? (
        <Alert>{g.exists}</Alert>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-background p-4">
            {info.pieces !== null && info.weightKg !== null && (
              <p className="text-sm text-muted">
                {format(g.items, { pieces: info.pieces, weight: info.weightKg })}
              </p>
            )}
            {categories.length === 0 && <Alert>{g.noCategories}</Alert>}
            <ItemsEditor
              dict={dict}
              lang={lang}
              rows={draft.items}
              categories={categories}
              onChange={(items) => update({ items })}
              onCategory={(created) => setAdded((all) => [...all, created])}
            />
          </div>

          <Question title={g.price}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field
                label={g.rate}
                type="number"
                min="0"
                step="any"
                value={draft.rate}
                onChange={(e) => update({ rate: e.target.value })}
              />
              <Select
                label={g.per}
                value={draft.unit}
                onChange={(e) => update({ unit: e.target.value as PriceUnit })}
              >
                <option value="kg">{dict.money.perKg}</option>
                <option value="unit">{dict.money.perUnit}</option>
              </Select>
              <Select
                label={g.currency}
                value={draft.currency}
                onChange={(e) => update({ currency: e.target.value })}
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            {draft.adjustments.map((a) => (
              <div key={a.key} className="flex flex-col gap-1">
                <div className="grid items-end gap-3 sm:grid-cols-[1fr_9rem_auto]">
                  <Field
                    label={g.feeLabel}
                    dir="auto"
                    maxLength={100}
                    value={a.label}
                    onChange={(e) => setFee(a.key, { label: e.target.value })}
                  />
                  <Field
                    label={t.amount}
                    type="number"
                    step="any"
                    value={a.amount}
                    onChange={(e) => setFee(a.key, { amount: e.target.value })}
                  />
                  <RemoveButton
                    words={dict.master}
                    name={a.label}
                    label={`${dict.master.remove}: ${a.label}`}
                    onConfirm={() =>
                      update({ adjustments: draft.adjustments.filter((x) => x.key !== a.key) })
                    }
                  />
                </div>
                {a.written && (
                  <p className="text-xs text-muted">
                    {format(g.convert, { amount: a.written, currency: draft.currency })}
                  </p>
                )}
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => addFee("", "")}
            >
              {g.addFee}
            </Button>
            {draft.rate === "" ? (
              <p className="text-sm text-muted">{g.fromList}</p>
            ) : (
              <p className="text-sm font-semibold">{format(g.total, { total: money(total) })}</p>
            )}
            {draft.rate !== "" && stated !== null && stated !== total && (
              <Alert tone="info">
                {format(g.mismatch, { stated: money(stated), total: money(total) })}{" "}
                <button
                  type="button"
                  className="font-semibold underline"
                  onClick={() => addFee(g.difference, String((stated - total) / factor))}
                >
                  {g.useStated}
                </button>
              </Alert>
            )}
          </Question>
        </>
      )}

      <FilesReview dict={dict} files={draft.files} onChange={(files) => update({ files })} />
      <SenderQuestion
        dict={dict}
        authors={authorsOf(draft.messages)}
        members={members}
        value={draft.senders}
        onChange={(author, userId) => update({ senders: { ...draft.senders, [author]: userId } })}
      />
      <ChatReview
        names={Object.fromEntries(
          Object.entries(draft.senders).map(([author, id]) => [
            author,
            members.find((m) => m.userId === id)?.fullName,
          ]),
        )}
        dict={dict}
        messages={draft.messages}
        files={draft.files}
        onChange={(messages) => update({ messages })}
      />

      {error && <Alert>{error}</Alert>}
      <ActionBar>
        {step && (
          <span aria-live="polite" className="text-sm text-muted">
            {g.steps[step]}…
          </span>
        )}
        <Button variant="outline" disabled={started} onClick={onBack}>
          {t.back}
        </Button>
        <Button loading={!!step} onClick={() => void create()}>
          {t.create}
        </Button>
      </ActionBar>
    </div>
  );
}
