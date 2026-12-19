"use client";

import { z } from "zod";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { SimpleMasterPage } from "./simple-master-page";
import type { Archivable, MasterDict } from "./types";

const schema = z.object({ name: z.string().trim().min(1, "required").max(100) });

export function CategoriesPage({ dict }: { dict: MasterDict & Pick<Dictionary, "categories"> }) {
  const t = dict.categories;
  return (
    <SimpleMasterPage<Archivable>
      dict={dict}
      path="/categories"
      title={t.title}
      subtitle={t.subtitle}
      newLabel={t.new}
      editTitle={t.editTitle}
      emptyLabel={t.empty}
      schema={schema}
      fields={[{ key: "name", label: dict.master.name, read: (r) => r.name }]}
      columns={[]}
    />
  );
}
