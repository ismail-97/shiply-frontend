"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import type { MasterDict } from "./types";

interface Category {
  id: string;
  name: string;
}

/** A new category of items, from inside a shipment. */
export function CategoryForm({
  dict,
  onDone,
}: {
  dict: MasterDict;
  onDone: (created: Category) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError(dict.validation.required);
    setError(null);
    setSubmitting(true);
    try {
      const created = await authedApi<Category>("/categories", { body: { name: name.trim() } });
      toast.success(dict.master.saved);
      onDone(created);
    } catch (err) {
      setError(errorMessage(err, dict.errors));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <Field
        label={dict.master.name}
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {dict.master.cancel}
          </Button>
        </DialogClose>
        <Button type="submit" loading={submitting}>
          {dict.master.create}
        </Button>
      </div>
    </form>
  );
}
