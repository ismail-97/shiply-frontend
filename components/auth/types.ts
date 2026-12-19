import type { Dictionary } from "@/app/[lang]/dictionaries";

/** Only the dictionary slices the client forms need: keeps the payload sent to the browser small. */
export type FormDict = Pick<Dictionary, "common" | "errors" | "validation">;
export type FieldErrors = Record<string, string>;

export function translateFieldErrors(
  errors: FieldErrors,
  validation: Dictionary["validation"],
): FieldErrors {
  return Object.fromEntries(
    Object.entries(errors).map(([field, key]) => [
      field,
      validation[key as keyof typeof validation] ?? key,
    ]),
  );
}
