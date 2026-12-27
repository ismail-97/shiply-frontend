"use client";

import { useSyncExternalStore } from "react";
import { authedApi } from "@/lib/auth/session";
import { avatarOf } from "@/lib/files/edit-picture";

interface Profile {
  avatarUrl: string | null;
}
interface Changed extends Profile {
  userId: string;
}

// The signed-in person's picture once loaded or changed here, so every circle shows it at once.
let own: Changed | null = null;
const listeners = new Set<() => void>();
function setOwn(next: Changed) {
  own = next;
  listeners.forEach((l) => l());
}

export async function loadOwnAvatar(userId: string, signal: AbortSignal): Promise<void> {
  const { avatarUrl } = await authedApi<Profile>("/profile", { signal });
  if (!signal.aborted) setOwn({ userId, avatarUrl });
}

/** Scales the picture down, uploads it and puts it in place of the one before. */
export async function saveOwnAvatar(userId: string, picture: File): Promise<void> {
  const avatar = await avatarOf(picture);
  const { uploadId, uploadUrl } = await authedApi<{ uploadId: string; uploadUrl: string }>(
    "/profile/avatar",
    { body: { contentType: avatar.type, size: avatar.size } },
  );
  const sent = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": avatar.type },
    body: avatar,
  });
  if (!sent.ok) throw new Error(`Storage answered ${sent.status}`);
  const { avatarUrl } = await authedApi<Profile>("/profile/avatar/complete", {
    body: { uploadId },
  });
  setOwn({ userId, avatarUrl });
}

export async function removeOwnAvatar(userId: string): Promise<void> {
  await authedApi("/profile/avatar", { method: "DELETE" });
  setOwn({ userId, avatarUrl: null });
}

/** What this page knows about the signed-in person's picture; null until it is loaded. */
export function useOwnAvatar(): Changed | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => own,
    () => null,
  );
}
