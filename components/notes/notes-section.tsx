"use client";

import { MessageCircleReply } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { MessageFiles } from "@/components/chat/message-files";
import { Button } from "@/components/ui/button";
import { RemoveButton } from "@/components/ui/remove-button";
import { useApiResource } from "@/hooks/use-api-resource";
import { authedApi } from "@/lib/auth/session";
import type { ChatRef, Note } from "@/lib/chat/types";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Paginated } from "@/lib/pagination";
import { useRealtime } from "@/lib/realtime";
import { formatWhen } from "@/lib/shipments/format";

/** Shown at first, and then the most the API gives at once. */
const FEW = 5;
const ALL = 100;

/** What the team wrote down about a shipment or ticket, and who did. Newest first. */
export function NotesSection({
  dict,
  lang,
  targetType,
  targetId,
  typed,
}: ChatRef & {
  dict: Pick<Dictionary, "chat" | "errors" | "files" | "master">;
  lang: string;
  /** The notes field of the record's own form. */
  typed: { text: string | null; by: string | null };
}) {
  const t = dict.chat;
  const headingId = useId();
  const [limit, setLimit] = useState(FEW);
  const [version, setVersion] = useState(0);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const path = `/${targetType}s/${targetId}/notes`;
  const { data, error } = useApiResource<Paginated<Note>>(
    `${path}?limit=${limit}`,
    dict.errors,
    version,
  );
  const reload = () => setVersion((v) => v + 1);
  useRealtime("connect", reload);
  useRealtime("note:changed", (n) => {
    if (n.targetType === targetType && n.targetId === targetId) reload();
  });

  const notes = data?.items ?? [];
  const more = (data?.meta.total ?? 0) - notes.length;

  const fail = (err: unknown) => toast.error(errorMessage(err, dict.errors));
  const act = (action: string) =>
    authedApi(`${path}/${action}`, { method: "POST" }).then(reload).catch(fail);

  async function add(e: FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body || saving) return;
    setSaving(true);
    try {
      await authedApi(path, { body: { body } });
      setDraft("");
      reload();
    } catch (err) {
      fail(err);
    }
    setSaving(false);
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-line bg-background p-4 text-sm"
    >
      <h2 id={headingId} className="font-semibold">
        {dict.master.notes}
      </h2>
      {error && <p className="mt-1 text-danger">{error}</p>}
      {data && notes.length === 0 && !typed.text && <p className="mt-1 text-muted">{t.noNotes}</p>}
      <ul className="divide-y divide-line">
        {notes.map((n) => (
          <li key={n.id} className="flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">
                <bdi className="font-medium text-foreground">{n.author.name}</bdi> ·{" "}
                {formatWhen(n.createdAt, lang)}
              </p>
              {n.replyTo && (
                <p className="truncate border-s-2 border-accent ps-2 text-xs text-muted">
                  <bdi>{`${n.replyTo.author}: ${n.replyTo.body || t.quoteFiles}`}</bdi>
                </p>
              )}
              {n.files.length > 0 && (
                <MessageFiles
                  dict={dict}
                  lang={lang}
                  files={n.files}
                  sentAt={n.createdAt}
                  onError={(message) => toast.error(message)}
                />
              )}
              {n.body && (
                <p dir="auto" className="break-words whitespace-pre-wrap">
                  {n.body}
                </p>
              )}
              {n.movedBy && (
                <p className="text-xs text-muted">{format(t.movedBy, { name: n.movedBy })}</p>
              )}
            </div>
            {n.movedBy && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t.toChat}
                title={t.toChat}
                className="size-8 shrink-0 rounded-full border-0 text-muted hover:bg-accent-soft hover:text-accent-text"
                onClick={() => void act(`${n.id}/to-chat`)}
              >
                <MessageCircleReply aria-hidden className="size-4" />
              </Button>
            )}
            {n.removable && (
              <RemoveButton
                words={dict.master}
                label={t.removeNote}
                name={n.body.slice(0, 120) || t.quoteFiles}
                onConfirm={() => void act(`${n.id}/archive`)}
              />
            )}
          </li>
        ))}
        {typed.text && (
          <li className="py-2">
            {typed.by && (
              <p className="text-xs">
                <bdi className="font-medium">{typed.by}</bdi>
              </p>
            )}
            <p dir="auto" className="break-words whitespace-pre-wrap">
              {typed.text}
            </p>
          </li>
        )}
      </ul>
      {more > 0 && limit < ALL && (
        <Button type="button" size="sm" variant="ghost" onClick={() => setLimit(ALL)}>
          {format(t.moreNotes, { count: more })}
        </Button>
      )}
      <form onSubmit={add} className="mt-2 flex items-end gap-2">
        <textarea
          aria-label={t.writeNote}
          placeholder={t.writeNote}
          dir="auto"
          rows={1}
          maxLength={4000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="field-sizing-content max-h-40 min-h-10 min-w-0 flex-1 resize-none rounded-lg border border-line bg-background px-3 py-2 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
        <Button type="submit" variant="outline" loading={saving} disabled={!draft.trim()}>
          {t.addNote}
        </Button>
      </form>
    </section>
  );
}
