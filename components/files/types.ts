import type { Dictionary } from "@/app/[lang]/dictionaries";

export type FilesDict = Pick<Dictionary, "files" | "errors">;

export type FileTarget = "shipment" | "ticket" | "traveler" | "payment";

export interface PortalFile {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
  createdAt: string;
  /** Set for images only. */
  previewUrl: string | null;
}

export interface Attachment extends PortalFile {
  shared: boolean;
  /** How many pieces the picture shows, when someone counted them. */
  pieces: number | null;
  createdBy: string;
  /** The sender in the chat it was imported from, and when it was sent. */
  sentBy: string | null;
  sentAt: string | null;
  archivedAt: string | null;
}

export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function formatSize(bytes: number, lang: string): string {
  const mb = bytes >= 1024 * 1024;
  return new Intl.NumberFormat(lang, {
    style: "unit",
    unit: mb ? "megabyte" : "kilobyte",
    maximumFractionDigits: 1,
  }).format(bytes / (mb ? 1024 * 1024 : 1024));
}
