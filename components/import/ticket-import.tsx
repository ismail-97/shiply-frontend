"use client";

import { useState } from "react";
import type { BagType } from "@/components/travel/leg-editor";
import { Alert } from "@/components/ui/alert";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { DecideStep } from "./decide-step";
import { ImportDialog, type Stage } from "./import-dialog";
import { lookUp, type Found } from "./lookup";
import { PreviewStep } from "./preview-step";
import { Done, UploadBox } from "./shared";
import type { Draft, ImportDict, Source, Member } from "./types";

export function TicketImport({
  dict,
  lang,
  onClose,
  onImported,
}: {
  dict: ImportDict;
  lang: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const t = dict.importer;
  const [read, setRead] = useState<{ source: Source; found: Found } | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [created, setCreated] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const types = useApiResource<Paginated<BagType>>(
    "/baggage-types?sort=name&limit=100",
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
      const names = [source.itinerary?.passenger, source.title].filter((n) => !!n) as string[];
      setRead({ source, found: await lookUp(source, names) });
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

  const failure = error ?? types.error ?? settings.error ?? team.error;
  const ready = types.data && settings.data && team.data;
  // Customers never take part in the team's chats.
  const members = team.data?.items.filter((m) => m.role !== "customer") ?? [];
  const stage: Stage = !read ? "upload" : created ? "done" : draft ? "preview" : "decide";
  return (
    <ImportDialog
      dict={dict}
      closeLabel={dict.table.close}
      subtitle={t.subtitle}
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
              <DecideStep
                dict={dict}
                lang={lang}
                source={read.source}
                found={read.found}
                types={types.data!.items}
                base={settings.data!.baseCurrency}
                members={members}
                onBack={restart}
                onDone={setDraft}
              />
            </div>
            {draft && (
              <PreviewStep
                dict={dict}
                lang={lang}
                initial={draft}
                types={types.data!.items}
                base={settings.data!.baseCurrency}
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
