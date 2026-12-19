"use client";

import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { RemoveDialog, RoleDialog } from "./member-dialogs";
import { canManage, type Member, type TeamDict } from "./types";

const ROLE_FILTERS = ["owner", "admin", "editor", "customer"] as const;

export function MembersTable({
  dict,
  lang,
  actorRole,
  actorUserId,
  company,
  query,
}: {
  dict: TeamDict;
  lang: string;
  actorRole: string;
  actorUserId: string;
  company: string;
  query: ReturnType<typeof usePaginatedQuery<Member>>;
}) {
  const t = dict.team;
  const [roleFor, setRoleFor] = useState<Member | null>(null);
  const [removeFor, setRemoveFor] = useState<Member | null>(null);
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });

  async function setStatus(m: Member, status: "active" | "suspended") {
    try {
      await authedApi(`/team/members/${m.id}`, { method: "PATCH", body: { status } });
      toast.success(
        format(status === "suspended" ? t.toasts.suspended : t.toasts.reactivated, {
          name: m.fullName,
        }),
      );
      query.refetch();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  const columns: Column<Member>[] = [
    {
      key: "name",
      header: t.columns.name,
      sortKey: "name",
      cell: (m) => (
        <span className="font-medium">
          {m.fullName}
          {m.userId === actorUserId && (
            <span className="ms-2 rounded bg-surface px-1.5 py-0.5 text-xs font-normal text-muted">
              {t.you}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "email",
      header: t.columns.email,
      sortKey: "email",
      cell: (m) => <span dir="ltr">{m.email}</span>,
    },
    { key: "role", header: t.columns.role, sortKey: "role", cell: (m) => dict.roles[m.role] },
    {
      key: "status",
      header: t.columns.status,
      cell: (m) => (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            m.status === "active"
              ? "bg-pay-paid-bg text-pay-paid-fg"
              : "bg-pay-unpaid-bg text-pay-unpaid-fg",
          )}
        >
          {t.status[m.status]}
        </span>
      ),
    },
    {
      key: "joined",
      header: t.columns.joined,
      sortKey: "joined",
      cell: (m) => date.format(new Date(m.joinedAt)),
    },
    {
      key: "actions",
      header: t.columns.actions,
      className: "w-12 text-end",
      cell: (m) =>
        m.userId === actorUserId || !canManage(actorRole, m.role) ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={format(t.actions.menu, { name: m.fullName })}
              >
                <MoreHorizontal aria-hidden className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {m.role !== "customer" && (
                <DropdownMenuItem onSelect={() => setRoleFor(m)}>
                  {t.actions.changeRole}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onSelect={() => void setStatus(m, m.status === "active" ? "suspended" : "active")}
              >
                {m.status === "active" ? t.actions.suspend : t.actions.reactivate}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-danger" onSelect={() => setRemoveFor(m)}>
                {t.actions.remove}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        query={query}
        rowTitle={(m) => m.fullName}
        getRowId={(m) => m.id}
        dict={dict.table}
        emptyTitle={t.emptyMembers}
        toolbar={
          <Select
            aria-label={t.columns.role}
            className="h-9 w-auto"
            value={query.filters.role ?? ""}
            onChange={(e) => query.setFilter("role", e.target.value || undefined)}
          >
            <option value="">{t.filters.allRoles}</option>
            {ROLE_FILTERS.map((r) => (
              <option key={r} value={r}>
                {dict.roles[r]}
              </option>
            ))}
          </Select>
        }
      />
      <RoleDialog
        dict={dict}
        member={roleFor}
        actorRole={actorRole}
        onClose={() => setRoleFor(null)}
        onDone={query.refetch}
      />
      <RemoveDialog
        dict={dict}
        member={removeFor}
        company={company}
        onClose={() => setRemoveFor(null)}
        onDone={query.refetch}
      />
    </>
  );
}
