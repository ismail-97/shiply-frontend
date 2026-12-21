"use client";

import { Check, X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SharedDict } from "./types";

const STAGES = ["upload", "decide", "preview", "done"] as const;

export type Stage = (typeof STAGES)[number];

function Steps({ dict, stage }: { dict: SharedDict; stage: Stage }) {
  const current = STAGES.indexOf(stage);
  return (
    <ol className="flex items-center gap-2">
      {STAGES.map((name, i) => (
        <li
          key={name}
          aria-current={i === current ? "step" : undefined}
          className={cn("flex items-center gap-2", i < STAGES.length - 1 && "flex-1")}
        >
          <span
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors",
              i <= current ? "bg-accent text-white" : "bg-surface text-muted",
            )}
          >
            {i < current || stage === "done" ? <Check aria-hidden className="size-3.5" /> : i + 1}
          </span>
          <span
            className={cn(
              "text-xs font-medium",
              i === current ? "text-foreground" : "hidden text-muted sm:inline",
            )}
          >
            {dict.importer.stages[name]}
          </span>
          {i < STAGES.length - 1 && (
            <span
              aria-hidden
              className={cn("h-px flex-1", i < current ? "bg-accent" : "bg-line")}
            />
          )}
        </li>
      ))}
    </ol>
  );
}

/** The frame of an import. Closing it forgets the answers, so that is confirmed first. */
export function ImportDialog({
  dict,
  closeLabel,
  subtitle,
  stage,
  busy,
  onClose,
  children,
}: {
  dict: SharedDict;
  closeLabel: string;
  subtitle: string;
  stage: Stage;
  /** Records are being created: it cannot be closed now. */
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = dict.importer;
  const [asking, setAsking] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const unsaved = stage === "decide" || stage === "preview";

  useEffect(() => {
    // Newer browsers return a promise from scrollTo, which React would call as a clean-up.
    body.current?.scrollTo({ top: 0 });
  }, [stage]);

  function close() {
    if (busy) return;
    if (unsaved) setAsking(true);
    else onClose();
  }

  return (
    <D.Root open onOpenChange={(open) => !open && close()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-panel/60 backdrop-blur-sm" />
        <D.Content
          // A stray click beside the window must not throw the answers away.
          onInteractOutside={(e) => e.preventDefault()}
          className="auth-enter fixed inset-0 z-50 m-auto flex h-fit max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-3xl flex-col overflow-hidden rounded-2xl bg-background shadow-2xl outline-none"
        >
          <header className="flex flex-col gap-4 border-b border-line px-5 pt-5 pb-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <D.Title className="text-lg font-semibold tracking-tight">{t.title}</D.Title>
                <D.Description className="text-sm text-muted">{subtitle}</D.Description>
              </div>
              <button
                type="button"
                aria-label={closeLabel}
                disabled={busy}
                onClick={close}
                className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40"
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <Steps dict={dict} stage={stage} />
          </header>

          {asking && unsaved && (
            <div
              role="alertdialog"
              aria-label={t.discardQuestion}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-pay-partial-bd bg-pay-partial-bg px-5 py-3 text-sm text-pay-partial-fg"
            >
              <span className="font-medium">{t.discardQuestion}</span>
              <span className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setAsking(false)}>
                  {t.keep}
                </Button>
                <Button size="sm" variant="danger" onClick={onClose}>
                  {t.discard}
                </Button>
              </span>
            </div>
          )}

          <div ref={body} className="min-h-0 overflow-y-auto bg-surface px-4 pt-4 sm:px-5">
            {children}
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
