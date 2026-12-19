import { authedApi } from "@/lib/auth/session";

/**
 * Opens a file through a short-lived link. The tab is opened before the request, because browsers
 * block tabs opened after waiting.
 */
export async function openFile(path: string): Promise<void> {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const { url } = await authedApi<{ url: string }>(path);
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (err) {
    tab?.close();
    throw err;
  }
}
