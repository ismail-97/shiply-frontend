"use client";

import { Trash2 } from "lucide-react";
import { useState, type ComponentProps } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Dialog, DialogContent } from "./dialog";

/** The one way to remove something: a quiet icon that turns red and asks before it acts. */
export function RemoveButton({
  words,
  label,
  name,
  onConfirm,
  className,
  ...rest
}: Omit<ComponentProps<typeof Button>, "children" | "onClick"> & {
  words: Pick<Dictionary["master"], "confirmRemove" | "cancel" | "remove">;
  label: string;
  /** What is about to go, when it has a name. */
  name?: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        className={cn(
          "size-8 shrink-0 rounded-full border-0 text-muted hover:bg-danger/10 hover:text-danger dark:hover:bg-danger/15",
          className,
        )}
        onClick={() => setAsking(true)}
        {...rest}
      >
        <Trash2 aria-hidden className="size-4" />
      </Button>
      <Dialog open={asking} onOpenChange={setAsking}>
        {asking && (
          <DialogContent title={words.confirmRemove} description={name} className="max-w-sm">
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAsking(false)}>
                {words.cancel}
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setAsking(false);
                  onConfirm();
                }}
              >
                {words.remove}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
