"use client";

import { Attachments } from "@/components/files/attachments";
import { useState } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useSession } from "@/lib/auth/session";
import { DetailList } from "@/components/ui/detail-list";
import { PhoneList } from "./contact-details";
import { ArchivedFilter } from "./archived-filter";
import { RowActions } from "./row-actions";
import { TravelerForm, type Traveler } from "./traveler-form";
import { canEditMasterData, type MasterDict } from "./types";

type Dict = MasterDict & Pick<Dictionary, "travelers" | "files">;

export function TravelersPage({ dict, lang }: { dict: Dict; lang: string }) {
  const t = dict.travelers;
  const session = useSession();
  const canEdit = session.status === "authenticated" && canEditMasterData(session.session.role);
  const query = usePaginatedQuery<Traveler>({
    path: "/travelers",
    initialSort: { sort: "name", order: "asc" },
    initialFilters: { archived: "active" },
  });
  const [editing, setEditing] = useState<Traveler | "new" | null>(null);

  const columns: Column<Traveler>[] = [
    {
      key: "name",
      header: dict.master.name,
      sortKey: "name",
      cell: (r) => (
        <span className={r.archivedAt ? "text-muted line-through" : "font-medium"}>{r.name}</span>
      ),
    },
    {
      key: "phone",
      header: t.phone,
      cell: (r) => <span dir="ltr">{r.phones[0]?.number ?? "—"}</span>,
    },
    { key: "idNote", header: t.idNote, cell: (r) => r.idNote ?? "—" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        {canEdit && <Button onClick={() => setEditing("new")}>{t.new}</Button>}
      </header>
      {!canEdit && session.status === "authenticated" && (
        <Alert tone="info">{dict.master.readOnly}</Alert>
      )}

      <DataTable
        columns={columns}
        query={query}
        rowTitle={(r) => r.name}
        renderDetail={(r) => (
          <div className="flex flex-col gap-4">
            <DetailList
              items={[
                { label: t.phone, value: <PhoneList phones={r.phones} /> },
                { label: t.idNote, value: r.idNote },
                { label: dict.master.notes, value: r.notes },
              ]}
            />
            {canEdit && (
              <Attachments
                key={r.id}
                dict={dict}
                lang={lang}
                targetType="traveler"
                targetId={r.id}
              />
            )}
          </div>
        )}
        renderActions={(r, close) =>
          canEdit && (
            <RowActions
              dict={dict}
              path="/travelers"
              item={r}
              onEdit={() => setEditing(r)}
              onArchived={() => {
                close();
                query.refetch();
              }}
            />
          )
        }
        getRowId={(r) => r.id}
        dict={dict.table}
        emptyTitle={t.empty}
        toolbar={
          <ArchivedFilter
            dict={dict.master}
            value={(query.filters.archived as "active" | "archived" | "all") ?? "active"}
            onChange={(v) => query.setFilter("archived", v)}
          />
        }
      />

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <DialogContent
            title={editing === "new" ? t.new : t.editTitle}
            description={dict.master.archiveHint}
            className="max-h-[90vh] overflow-y-auto"
          >
            <TravelerForm
              key={editing === "new" ? "new" : editing.id}
              dict={dict}
              traveler={editing === "new" ? null : editing}
              onDone={() => {
                setEditing(null);
                query.refetch();
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
