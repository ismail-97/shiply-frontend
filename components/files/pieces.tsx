"use client";

import { useState } from "react";
import { authedApi } from "@/lib/auth/session";
import { format } from "@/lib/i18n/format";
import type { FilesDict } from "./types";

export const piecesText = (t: FilesDict["files"], count: number) =>
  format(count === 1 ? t.piece : t.pieces, { count });

/** The corner label of a picture that says how many pieces it shows. */
export function PiecesBadge({
  t,
  count,
}: {
  t: FilesDict["files"];
  count: number | null | undefined;
}) {
  if (!count) return null;
  return (
    <span className="pointer-events-none absolute start-1 top-1 rounded-full bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">
      {piecesText(t, count)}
    </span>
  );
}

/** Sets or clears the number of pieces a picture shows; saved when the field is left. */
export function PiecesField({
  t,
  id,
  value,
  onSaved,
  onFailed,
}: {
  t: FilesDict["files"];
  id: string;
  value: number | null;
  onSaved: () => void;
  onFailed: (error: unknown) => void;
}) {
  const [text, setText] = useState(value ? String(value) : "");

  async function save() {
    const next = text.trim() === "" ? null : Number(text);
    if (next === (value ?? null)) return;
    if (next !== null && (!Number.isInteger(next) || next < 1 || next > 9999)) {
      setText(value ? String(value) : "");
      return;
    }
    try {
      await authedApi(`/attachments/${id}`, { method: "PATCH", body: { pieces: next } });
    } catch (err) {
      onFailed(err);
    }
    onSaved();
  }

  return (
    <label className="flex items-center gap-2 text-xs">
      {t.piecesLabel}
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={9999}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => void save()}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="h-8 w-20 rounded-lg border border-line bg-background px-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
    </label>
  );
}
