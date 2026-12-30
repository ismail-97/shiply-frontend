import { authedApi } from "@/lib/auth/session";
import type { FileTarget } from "./types";

/** Reserves the record, sends the bytes straight to storage, then confirms. */
export async function uploadFile(
  targetType: FileTarget,
  targetId: string,
  file: File,
  failed: string,
  more?: {
    /** The flight of the ticket it belongs to; the first one when left out. */
    ticketLegId?: string;
    /** Who sent the file in the chat it was imported from, and when. */
    sentBy?: string;
    sentAt?: string;
  },
): Promise<void> {
  const { id, uploadUrl } = await authedApi<{ id: string; uploadUrl: string }>("/attachments", {
    body: {
      targetType,
      targetId,
      fileName: file.name.slice(-200),
      contentType: file.type,
      size: file.size,
      ...more,
    },
  });
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  }).catch(() => null);
  if (!sent?.ok) throw new Error(failed);
  await authedApi(`/attachments/${id}/complete`, { method: "POST" });
}
