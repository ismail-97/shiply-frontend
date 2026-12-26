import { format } from "@/lib/i18n/format";
import { formatDay, formatTime } from "@/lib/shipments/format";
import type { Attachment, FilesDict } from "./types";

/** Who sent a file imported from a chat, and when; empty for a file uploaded here. */
export function senderLine(f: Attachment, dict: FilesDict, lang: string): string {
  if (!f.sentBy) return "";
  const when = f.sentAt ? `${formatDay(f.sentAt, lang)} ${formatTime(f.sentAt, lang)}` : "";
  return format(dict.files.sentBy, { name: f.sentBy, time: when }).replace(/ · $/, "");
}
