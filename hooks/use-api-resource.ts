"use client";

import { useEffect, useState } from "react";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";

/** Loads one record. Reloads when the path, company or `refreshKey` changes. */
export function useApiResource<T>(path: string, errors: Record<string, string>, refreshKey = 0) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    const controller = new AbortController();
    authedApi<T>(path, { signal: controller.signal })
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(err, errors));
      });
    return () => controller.abort();
  }, [path, tenantId, refreshKey, errors]);

  return { data, error };
}
