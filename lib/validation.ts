import { z } from "zod";

// Messages are dictionary keys (validation.<key>), translated by the form. These mirror the backend
// rules for instant feedback; the backend remains the authority.
const bytes = (s: string) => new TextEncoder().encode(s).length;

export const emailField = z.string().trim().min(1, "required").pipe(z.email("email"));

/** bcrypt ignores everything past 72 BYTES; Arabic/Turkish characters take 2+ bytes each. */
export const newPasswordField = z
  .string()
  .min(10, "passwordMin")
  .refine((p) => bytes(p) <= 72, "passwordMax");

export const loginSchema = z.object({ email: emailField, password: z.string().min(1, "required") });
export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "nameMin"),
  companyName: z.string().trim().min(2, "nameMin"),
  email: emailField,
  password: newPasswordField,
});
export const forgotSchema = z.object({ email: emailField });
export const resetSchema = z.object({ password: newPasswordField });

/** Runs a schema and returns { ok, data } or { ok: false, errors: { field: messageKey } }. */
export function validate<T extends z.ZodType>(
  schema: T,
  input: unknown,
): { ok: true; data: z.infer<T> } | { ok: false; errors: Record<string, string> } {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}
