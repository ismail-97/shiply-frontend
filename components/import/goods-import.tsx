"use client";

import { useState } from "react";
import type { Category } from "@/components/shipments/item-rows";
import { Alert } from "@/components/ui/alert";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import type { GoodsDraft } from "./goods-create";
import { GoodsDecideStep } from "./goods-decide-step";
import { GoodsPreviewStep } from "./goods-preview-step";
import { ImportDialog, type Stage } from "./import-dialog";
import type { Named } from "./lookup";
import { Done, UploadBox } from "./shared";
import type { GoodsDict, Source, Member } from "./types";

interface Read {
  source: Source;
  names: string[];
  customers: Named[];
}

/** A group is usually named "customer - traveler - date": each part without digits could be them. */
const namesIn = (source: Source) => [
  ...new Set(
    [...source.title.split(" - "), ...source.contacts.map((c) => c.name)]
      .map((n) => n.trim())
      .filter((n) => n && !/\p{N}/u.test(n)),
  ),
];

/** Saved customers that match, so the person is asked before one is duplicated. */
async function findCustomers(names: string[]): Promise<Named[]> {
  const found = new Map<string, Named>();
  for (const name of names) {
    const q = encodeURIComponent(name.slice(0, 100));
    const page = await authedApi<Paginated<Named>>(`/customers?limit=5&q=${q}`);
    for (const c of page.items) found.set(c.id, c);
  }
  return [...found.values()];
}

export function GoodsImport({
  dict,
  lang,
  onClose,
  onImported,
}: {
  dict: GoodsDict;
  lang: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const t = dict.importer;
  const [read, setRead] = useState<Read | null>(null);
  const [draft, setDraft] = useState<GoodsDraft | null>(null);
  const [created, setCreated] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const categories = useApiResource<Paginated<Category>>(
    "/categories?sort=name&limit=100",
    dict.errors,
  );
  const settings = useApiResource<{ baseCurrency: string }>("/settings", dict.errors);
  const team = useApiResource<Paginated<Member>>("/team/members?limit=100&sort=name", dict.errors);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const source = await authedApi<Source>("/imports/whatsapp", { body: form });
      const names = namesIn(source);
      setRead({ source, names, customers: await findCustomers(names) });
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setBusy(false);
    }
  }

  function restart() {
    setRead(null);
    setDraft(null);
    setCreated(false);
  }

  const failure = error ?? categories.error ?? settings.error ?? team.error;
  const ready = categories.data && settings.data && team.data;
  // Customers never take part in the team's chats.
  const members = team.data?.items.filter((m) => m.role !== "customer") ?? [];
  const stage: Stage = !read ? "upload" : created ? "done" : draft ? "preview" : "decide";
  return (
    <ImportDialog
      dict={dict}
      closeLabel={dict.table.close}
      subtitle={t.goods.subtitle}
      stage={stage}
      busy={creating}
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        {failure && <Alert>{failure}</Alert>}

        {!read && (
          <UploadBox dict={dict} busy={busy} disabled={!ready} onFile={(f) => void upload(f)} />
        )}

        {read && ready && !created && (
          <>
            {read.source.skipped.length > 0 && (
              <Alert tone="info">
                {format(t.skipped, { names: read.source.skipped.join(", ") })}
              </Alert>
            )}
            {/* Kept mounted so that going back does not lose the answers. */}
            <div hidden={!!draft}>
              <GoodsDecideStep
                dict={dict}
                lang={lang}
                source={read.source}
                names={read.names}
                customers={read.customers}
                currency={settings.data!.baseCurrency}
                members={members}
                onBack={restart}
                onDone={setDraft}
              />
            </div>
            {draft && (
              <GoodsPreviewStep
                dict={dict}
                lang={lang}
                initial={draft}
                info={read.source.shipment}
                categories={categories.data!.items}
                members={members}
                onBack={() => setDraft(null)}
                onBusy={setCreating}
                onCreated={() => {
                  setCreating(false);
                  setCreated(true);
                  onImported();
                }}
              />
            )}
          </>
        )}

        {created && (
          <Done dict={dict} closeLabel={dict.table.close} onAnother={restart} onClose={onClose} />
        )}
      </div>
    </ImportDialog>
  );
}
