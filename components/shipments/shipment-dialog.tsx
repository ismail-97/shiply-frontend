"use client";

import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ShipmentsDict } from "@/lib/shipments/types";
import { BulkShipmentsForm } from "./bulk-shipments-form";
import { ShipmentForm } from "./shipment-form";

const MODES = ["one", "bulk"] as const;

export function NewShipmentDialog({
  dict,
  lang,
  open,
  onClose,
  onSaved,
  onCreated,
}: {
  dict: ShipmentsDict;
  lang: string;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Shipments were created while the dialog stays open. */
  onCreated: () => void;
}) {
  const t = dict.shipments;
  const [mode, setMode] = useState<(typeof MODES)[number]>("one");
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      {open && (
        <DialogContent title={t.new} className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <div role="radiogroup" aria-label={t.new} className="mb-5 grid gap-3 sm:grid-cols-2">
            {MODES.map((m) => (
              <label
                key={m}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-background p-4 transition-colors hover:bg-surface has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name="shipment-mode"
                  checked={mode === m}
                  onChange={() => setMode(m)}
                  className="mt-0.5 size-4 shrink-0 accent-accent"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">
                    {m === "one" ? t.modeOne : t.modeBulk}
                  </span>
                  <span className="text-xs text-muted">
                    {m === "one" ? t.modeOneHint : t.modeBulkHint}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {mode === "one" ? (
            <ShipmentForm dict={dict} lang={lang} shipment={null} onDone={onSaved} />
          ) : (
            <BulkShipmentsForm
              dict={dict}
              lang={lang}
              onClose={onClose}
              onSaved={onSaved}
              onCreated={onCreated}
            />
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
