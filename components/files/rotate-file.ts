import { authedApi } from "@/lib/auth/session";
import { rotatePicture } from "@/lib/files/rotate";
import { MAX_FILE_BYTES, type Attachment, type FilesDict } from "./types";

/** Turns a stored picture and saves it in place of the old one, which is then deleted. */
export async function rotateFile(
  id: string,
  degrees: number,
  t: FilesDict["files"],
): Promise<Attachment> {
  const { url } = await authedApi<{ url: string }>(`/attachments/${id}/url?inline=true`);
  // Past the browser's cache: a copy kept for an <img> may not be readable by a script.
  const stored = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!stored?.ok) throw new Error(t.rotateFailed);
  const picture = await stored.blob();
  const turned = await rotatePicture(picture, degrees).catch(() => {
    throw new Error(t.rotateFailed);
  });
  if (turned.size > MAX_FILE_BYTES) throw new Error(t.badSize);
  const { uploadId, uploadUrl } = await authedApi<{ uploadId: string; uploadUrl: string }>(
    `/attachments/${id}/rotation`,
    { body: { contentType: turned.type, size: turned.size } },
  );
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": turned.type },
    body: turned,
  }).catch(() => null);
  if (!sent?.ok) throw new Error(t.uploadFailed);
  return authedApi<Attachment>(`/attachments/${id}/rotation/complete`, {
    body: { uploadId, contentType: turned.type },
  });
}
