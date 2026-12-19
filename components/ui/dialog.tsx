"use client";

import { Dialog as D } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogClose = D.Close;

/** Centered modal. `title` is required for screen readers; `description` is optional supporting text. */
export function DialogContent({
  title,
  description,
  children,
  className,
  ...rest
}: ComponentProps<typeof D.Content> & {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <D.Content
        aria-describedby={description ? rest["aria-describedby"] : undefined}
        className={cn(
          "fixed start-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-y-1/2 rounded-xl border border-line bg-background p-6 shadow-xl outline-none ltr:-translate-x-1/2 rtl:translate-x-1/2",
          className,
        )}
        {...rest}
      >
        <D.Title className="text-lg font-semibold tracking-tight">{title}</D.Title>
        {description ? (
          <D.Description className="mt-1 text-sm text-muted">{description}</D.Description>
        ) : null}
        <div className="mt-5">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
