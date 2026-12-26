"use client";

import { Search } from "lucide-react";
import { Popover } from "radix-ui";
import { useMemo, useState, type ReactNode } from "react";

/** A message that can be named as the one being answered. */
export interface ReplyCandidate {
  id: string;
  author: string;
  when: string;
  body: string;
}

export interface ReplyPickerWords {
  search: string;
  empty: string;
  /** Needed with `onClear`. */
  clear?: string;
}

const SHOWN = 50;

/**
 * A searchable list of messages to answer, nearest first. It sits in place, not in a layer of
 * its own, so it keeps working inside a dialog that holds the focus and the scroll.
 */
export function ReplyPicker({
  candidates,
  words,
  trigger,
  onPick,
  onClear,
}: {
  candidates: ReplyCandidate[];
  words: ReplyPickerWords;
  trigger: ReactNode;
  onPick: (id: string) => void;
  /** Offered when the message already has a reply link. */
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const found = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const hits = needle
      ? candidates.filter((c) => `${c.author} ${c.body}`.toLowerCase().includes(needle))
      : candidates;
    return hits.slice(0, SHOWN);
  }, [candidates, query]);

  const choose = (done: () => void) => {
    done();
    setOpen(false);
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Content
        align="start"
        sideOffset={4}
        collisionPadding={12}
        aria-label={words.search}
        className="z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-1 rounded-xl border border-line bg-background p-2 shadow-xl outline-none"
      >
        <label className="relative block">
          <Search
            aria-hidden
            className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={words.search}
            placeholder={words.search}
            dir="auto"
            className="h-9 w-full rounded-lg border border-line bg-background ps-8 pe-2 text-sm"
          />
        </label>
        {onClear && (
          <button
            type="button"
            onClick={() => choose(onClear)}
            className="rounded-lg px-2 py-1.5 text-start text-xs font-medium text-danger hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
          >
            {words.clear}
          </button>
        )}
        <ul className="flex max-h-64 flex-col overflow-y-auto">
          {found.length === 0 ? (
            <li className="px-2 py-3 text-sm text-muted">{words.empty}</li>
          ) : (
            found.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => choose(() => onPick(c.id))}
                  className="flex w-full flex-col gap-0.5 rounded-lg px-2 py-1.5 text-start text-xs hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <bdi className="font-medium text-accent-text">{c.author}</bdi>
                    <span dir="ltr" className="text-muted">
                      {c.when}
                    </span>
                  </span>
                  <bdi className="line-clamp-2 break-words text-muted">{c.body}</bdi>
                </button>
              </li>
            ))
          )}
        </ul>
      </Popover.Content>
    </Popover.Root>
  );
}
