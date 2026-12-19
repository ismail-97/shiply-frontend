"use client";

import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { SimpleMasterPage } from "./simple-master-page";
import type { Archivable, MasterDict } from "./types";

interface BaggageType extends Archivable {
  defaultMaxWeightKg: number | null;
  defaultEmptyWeightKg: number | null;
}

/** Blank means "no default"; otherwise a non-negative number. */
const weight = z
  .string()
  .trim()
  .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0), "number")
  .transform((v) => (v === "" ? null : Number(v)));

const schema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  defaultMaxWeightKg: weight,
  defaultEmptyWeightKg: weight,
});

const text = (n: number | null) => (n === null ? "" : String(n));

export function BaggageTypesPage({
  dict,
}: {
  dict: MasterDict & Pick<Dictionary, "baggageTypes">;
}) {
  const t = dict.baggageTypes;
  return (
    <SimpleMasterPage<BaggageType>
      dict={dict}
      path="/baggage-types"
      title={t.title}
      subtitle={t.subtitle}
      newLabel={t.new}
      editTitle={t.editTitle}
      emptyLabel={t.empty}
      schema={schema}
      fields={[
        { key: "name", label: dict.master.name, read: (r) => r.name },
        {
          key: "defaultMaxWeightKg",
          label: t.maxWeight,
          inputMode: "decimal",
          read: (r) => text(r.defaultMaxWeightKg),
        },
        {
          key: "defaultEmptyWeightKg",
          label: t.emptyWeight,
          inputMode: "decimal",
          read: (r) => text(r.defaultEmptyWeightKg),
        },
      ]}
      columns={[
        { key: "max", header: t.maxWeight, cell: (r) => r.defaultMaxWeightKg ?? "—" },
        { key: "empty", header: t.emptyWeight, cell: (r) => r.defaultEmptyWeightKg ?? "—" },
      ]}
    />
  );
}
