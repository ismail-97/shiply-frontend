import { authedApi } from "@/lib/auth/session";

/** Saves a file through a short-lived link. The link says "download", so the page stays put. */
export async function downloadFile(path: string): Promise<void> {
  const { url } = await authedApi<{ url: string }>(path);
  const link = document.createElement("a");
  link.href = url;
  link.download = "";
  link.click();
}
