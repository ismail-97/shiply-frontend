"use client";

import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Dialog, DialogContent } from "./dialog";

/** A plus beside a picker: makes what is missing from its list without leaving the form. */
export function CreateButton({
  label,
  description,
  wide,
  children,
}: {
  label: string;
  description?: string;
  /** For forms with several columns. */
  wide?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-10 shrink-0"
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
      >
        <Plus aria-hidden className="size-4" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {open && (
          <DialogContent
            title={label}
            description={description}
            className={cn("max-h-[90vh] overflow-y-auto", wide && "max-w-2xl")}
          >
            {/* React passes a submit up to the form this button sits in, though the page does not. */}
            <div onSubmit={(e) => e.stopPropagation()}>{children(() => setOpen(false))}</div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
