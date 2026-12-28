"use client";

import { useEffect, useState } from "react";
import { authedApi, useSession } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { ApiError } from "@/lib/http";

/** Loads one record. Reloads when the path, company or `refreshKey` changes; null loads nothing. */
export function useApiResource<T>(
  path: string | null,
  errors: Record<string, string>,
  refreshKey = 0,
) {
  const session = useSession();
  const tenantId = session.status === "authenticated" ? session.session.tenant.id : null;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!tenantId || !path) return;
    const controller = new AbortController();
    authedApi<T>(path, { signal: controller.signal })
      .then((res) => {
        setData(res);
        setError(null);
        setMissing(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(err, errors));
        setMissing(err instanceof ApiError && err.status === 404);
      });
    return () => controller.abort();
  }, [path, tenantId, refreshKey, errors]);

  /** `missing`: gone, or no longer the caller's to see; `data` may still hold the last copy. */
  return { data, error, missing };
}
