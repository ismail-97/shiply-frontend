"use client";

import { Select } from "@/components/ui/select";
import { format } from "@/lib/i18n/format";
import { Question } from "./shared";
import type { Member, Senders, SharedDict } from "./types";

/** The sender is not one of the team: only their name is kept. */
export const NOBODY = "none";

export const authorsOf = (messages: { author: string }[]) => [
  ...new Set(messages.map((m) => m.author)),
];

/** Which team member each sender in the chat is. Nothing is matched by itself. */
export function SenderQuestion({
  dict,
  authors,
  members,
  value,
  onChange,
}: {
  dict: SharedDict;
  authors: string[];
  members: Member[];
  value: Senders;
  onChange: (author: string, userId: string) => void;
}) {
  const t = dict.importer;
  return (
    <Question title={t.sendersQuestion}>
      <div className="grid gap-3 sm:grid-cols-2">
        {authors.map((author) => (
          <Select
            key={author}
            label={format(t.sender, { name: author })}
            value={value[author] ?? ""}
            onChange={(e) => onChange(author, e.target.value)}
          >
            <option value="">{t.choose}</option>
            <option value={NOBODY}>{t.notUser}</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.fullName} · {m.email}
              </option>
            ))}
          </Select>
        ))}
      </div>
    </Question>
  );
}
