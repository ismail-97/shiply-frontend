import { authedApi } from "@/lib/auth/session";
import type { ChatRef } from "./types";

export const MAX_CHAT_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES_PER_MESSAGE = 10;

const OFFICE = "application/vnd.openxmlformats-officedocument";

/** By extension: what browsers report for documents differs from one computer to the next. */
const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  weba: "audio/webm",
  wav: "audio/wav",
  pdf: "application/pdf",
  doc: "application/msword",
  xls: "application/vnd.ms-excel",
  ppt: "application/vnd.ms-powerpoint",
  docx: `${OFFICE}.wordprocessingml.document`,
  xlsx: `${OFFICE}.spreadsheetml.sheet`,
  pptx: `${OFFICE}.presentationml.presentation`,
  zip: "application/zip",
  txt: "text/plain",
  csv: "text/csv",
};

export const CHAT_FILE_ACCEPT = Object.keys(TYPES)
  .map((extension) => `.${extension}`)
  .join(",");

export const chatFileType = (file: File): string | undefined =>
  TYPES[file.name.split(".").pop()!.toLowerCase()];

/** Reserves the file and sends its bytes straight to storage; a message then carries the id. */
export async function uploadChatFile(
  { targetType, targetId }: ChatRef,
  file: File,
  failed: string,
): Promise<string> {
  const contentType = chatFileType(file)!;
  const { id, uploadUrl } = await authedApi<{ id: string; uploadUrl: string }>(
    `/${targetType}s/${targetId}/messages/files`,
    { body: { fileName: file.name.slice(-200), contentType, size: file.size } },
  );
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: file,
  }).catch(() => null);
  if (!sent?.ok) throw new Error(failed);
  return id;
}
