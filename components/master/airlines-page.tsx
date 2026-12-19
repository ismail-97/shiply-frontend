"use client";

import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { SimpleMasterPage } from "./simple-master-page";
import type { Archivable, MasterDict } from "./types";

interface Airline extends Archivable {
  iataCode: string | null;
}

const schema = z.object({
  name: z.string().trim().min(1, "required").max(100),
  iataCode: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === "" || /^[A-Z0-9]{2,3}$/.test(v), "iata")
    .transform((v) => v || null),
});

export function AirlinesPage({ dict }: { dict: MasterDict & Pick<Dictionary, "airlines"> }) {
  const t = dict.airlines;
  return (
    <SimpleMasterPage<Airline>
      dict={dict}
      path="/airlines"
      title={t.title}
      subtitle={t.subtitle}
      newLabel={t.new}
      editTitle={t.editTitle}
      emptyLabel={t.empty}
      schema={schema}
      fields={[
        { key: "name", label: dict.master.name, read: (r) => r.name },
        { key: "iataCode", label: t.iata, hint: t.iataHint, read: (r) => r.iataCode ?? "" },
      ]}
      columns={[
        { key: "iata", header: t.iata, cell: (r) => <span dir="ltr">{r.iataCode ?? "—"}</span> },
      ]}
    />
  );
}
