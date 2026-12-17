import { ApiError } from "@/lib/http";

/** Turns anything thrown by the API layer into a translated, user-facing sentence. */
export function errorMessage(err: unknown, errors: Record<string, string>): string {
  const code = err instanceof ApiError ? err.code : "UNKNOWN";
  return errors[code] ?? errors.UNKNOWN;
}
