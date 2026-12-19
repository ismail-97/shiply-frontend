"use client";

import { Toaster as Sonner } from "sonner";
import type { Direction } from "@/lib/i18n/config";

/** Mounted once per page. `dir` keeps toasts on the correct side in Arabic. */
export function Toaster({ dir }: { dir: Direction }) {
  return (
    <Sonner
      dir={dir}
      position={dir === "rtl" ? "bottom-left" : "bottom-right"}
      closeButton
      richColors
    />
  );
}
