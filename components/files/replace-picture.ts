import { authedApi } from "@/lib/auth/session";
import { editPicture, type PictureEdit } from "@/lib/files/edit-picture";
import { MAX_FILE_BYTES, type Attachment, type FilesDict } from "./types";

/** Turns or crops a stored picture and saves it in place of the old one, which is then deleted. */
export async function replacePicture(
  id: string,
  edit: PictureEdit,
  t: FilesDict["files"],
): Promise<Attachment> {
  const { url } = await authedApi<{ url: string }>(`/attachments/${id}/url?inline=true`);
  // Past the browser's cache: a copy kept for an <img> may not be readable by a script.
  const stored = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (!stored?.ok) throw new Error(t.editFailed);
  const picture = await stored.blob();
  const edited = await editPicture(picture, edit).catch(() => {
    throw new Error(t.editFailed);
  });
  if (edited.size > MAX_FILE_BYTES) throw new Error(t.badSize);
  const { uploadId, uploadUrl } = await authedApi<{ uploadId: string; uploadUrl: string }>(
    `/attachments/${id}/replacement`,
    { body: { contentType: edited.type, size: edited.size } },
  );
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": edited.type },
    body: edited,
  }).catch(() => null);
  if (!sent?.ok) throw new Error(t.uploadFailed);
  return authedApi<Attachment>(`/attachments/${id}/replacement/complete`, {
    body: { uploadId, contentType: edited.type },
  });
}
