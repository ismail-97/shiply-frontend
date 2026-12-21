/** Error from the backend (or the network). `code` is a stable key the UI translates. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: string[] = [],
  ) {
    super(code);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

/**
 * Low-level call to the backend through the same-origin `/api` rewrite.
 * Same-origin means the browser attaches the httpOnly refresh cookie by itself; JS never sees it.
 */
export async function request<T = void>(path: string, opts: RequestOptions = {}): Promise<T> {
  const form = opts.body instanceof FormData ? opts.body : null;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: opts.method ?? (opts.body === undefined ? "GET" : "POST"),
      credentials: "same-origin",
      headers: {
        // The browser sets the type of a form itself, with its boundary.
        ...(opts.body !== undefined && !form ? { "Content-Type": "application/json" } : {}),
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      },
      body: form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      cache: "no-store",
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err; // the caller cancelled
    throw new ApiError(0, "NETWORK");
  }

  if (res.status === 204) return undefined as T;
  const json: unknown = await res.json().catch(() => null);
  if (res.ok) return json as T;

  const body = (json ?? {}) as { code?: string; message?: unknown };
  const code =
    body.code ??
    (res.status === 429 ? "TOO_MANY_REQUESTS" : res.status === 400 ? "VALIDATION" : "UNKNOWN");
  throw new ApiError(
    res.status,
    code,
    Array.isArray(body.message) ? (body.message as string[]) : [],
  );
}
