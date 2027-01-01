"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Picked } from "@/components/travel/remote-multi-select";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { BADGE_KEY, STATUSES } from "@/lib/shipments/status";
import type { BackendStatus, ShipmentsDict } from "@/lib/shipments/types";
import { AssigneesField } from "./assignees-field";

type AssigneeMode = "keep" | "add" | "replace" | "clear";

/** One status and/or assignee change for every selected shipment, in a single request. */
export function BulkEditDialog({
  dict,
  ids,
  onClose,
  onSaved,
}: {
  dict: ShipmentsDict;
  ids: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = dict.shipments;
  const [status, setStatus] = useState<BackendStatus | "">("");
  const [mode, setMode] = useState<AssigneeMode>("keep");
  const [people, setPeople] = useState<Picked[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const picks = mode === "add" || mode === "replace";
  const incomplete = (!status && mode === "keep") || (picks && people.length === 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const assignees =
      mode === "keep"
        ? undefined
        : {
            mode: mode === "add" ? "add" : "replace",
            userIds: picks ? people.map((p) => p.id) : [],
          };
    try {
      const { updated } = await authedApi<{ updated: number }>("/shipments/bulk", {
        method: "PATCH",
        body: { ids, status: status || undefined, assignees },
      });
      toast.success(format(t.updatedMany, { count: updated }));
      onSaved();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        title={format(t.bulkEditTitle, { count: ids.length })}
        description={t.bulkEditHint}
      >
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          {error && <Alert>{error}</Alert>}
          <Select
            label={t.status}
            value={status}
            onChange={(e) => setStatus(e.target.value as BackendStatus | "")}
          >
            <option value="">{t.noChange}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {dict.status[BADGE_KEY[s]]}
              </option>
            ))}
          </Select>
          <Select
            label={t.assignee}
            value={mode}
            onChange={(e) => setMode(e.target.value as AssigneeMode)}
          >
            <option value="keep">{t.noChange}</option>
            <option value="add">{t.addAssignees}</option>
            <option value="replace">{t.replaceAssignees}</option>
            <option value="clear">{t.clearAssignees}</option>
          </Select>
          {picks && <AssigneesField dict={dict} value={people} onChange={setPeople} />}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
              {dict.master.cancel}
            </Button>
            <Button type="submit" loading={saving} disabled={incomplete}>
              {dict.master.save}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
