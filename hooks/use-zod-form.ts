"use client";

import { useState, type FormEvent } from "react";
import type { z } from "zod";
import { errorMessage } from "@/lib/errors";
import { validate } from "@/lib/validation";

/**
 * Small form helper: string values, Zod validation on submit, and a server error turned into a translated sentence.
 * Field errors are validation dictionary keys (`validation.<key>`), translated by the caller.
 */
export function useZodForm<S extends z.ZodType>(schema: S, initial: Record<string, string>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function setValue(name: string, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: "" } : e)); // clear a field's error once it is edited
  }

  /** Returns the `onSubmit` handler. `serverErrors` is the dictionary's `errors` map. */
  function handleSubmit(
    run: (data: z.infer<S>) => Promise<void>,
    serverErrors: Record<string, string>,
  ) {
    return async (e: FormEvent) => {
      e.preventDefault();
      setFormError(null);
      const result = validate(schema, values);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setSubmitting(true);
      try {
        await run(result.data);
      } catch (err) {
        setFormError(errorMessage(err, serverErrors));
      } finally {
        setSubmitting(false);
      }
    };
  }

  function reset() {
    setValues(initial);
    setErrors({});
    setFormError(null);
  }

  return { values, errors, formError, submitting, setValue, handleSubmit, reset };
}
