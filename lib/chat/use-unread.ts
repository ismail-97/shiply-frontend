"use client";

import { useCallback, useEffect, useState } from "react";
import { authedApi } from "@/lib/auth/session";
import { useRealtime } from "@/lib/realtime";

const CHUNK = 100;
const READ_EVENT = "shiply:chat-read";

/** Lets badges elsewhere on the screen know a chat was just read here. */
export const announceRead = () => window.dispatchEvent(new Event(READ_EVENT));

/** Unread messages per shipment, for the shipments on screen. */
export function useUnread(ids: string[]): Record<string, number> {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [nonce, setNonce] = useState(0);
  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    const all = key.split(",");
    const controller = new AbortController();
    const requests = Array.from({ length: Math.ceil(all.length / CHUNK) }, (_, i) =>
      authedApi<Record<string, number>>(
        `/unread-messages?ids=${all.slice(i * CHUNK, (i + 1) * CHUNK).join(",")}`,
        { signal: controller.signal },
      ),
    );
    Promise.all(requests)
      .then((parts) => setCounts(Object.assign({}, ...parts)))
      // A missing badge is not worth an error message.
      .catch(() => {});
    return () => controller.abort();
  }, [key, nonce]);

  useRealtime("message:new", (m) => {
    if (ids.includes(m.shipmentId)) refresh();
  });
  useRealtime("connect", refresh);
  useEffect(() => {
    window.addEventListener(READ_EVENT, refresh);
    return () => window.removeEventListener(READ_EVENT, refresh);
  }, [refresh]);

  return counts;
}
