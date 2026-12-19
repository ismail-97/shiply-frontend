"use client";

import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import type { Column } from "@/components/data-table/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import type { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import type { Invitation, InvitationStatus, TeamDict } from "./types";

const STATUSES: InvitationStatus[] = ["pending", "expired", "accepted", "revoked"];

export function InvitationsTable({
  dict,
  lang,
  query,
}: {
  dict: TeamDict;
  lang: string;
  query: ReturnType<typeof usePaginatedQuery<Invitation>>;
}) {
  const t = dict.team;
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });

  async function act(i: Invitation, kind: "resend" | "revoke") {
    try {
      if (kind === "resend")
        await authedApi(`/team/invitations/${i.id}/resend`, { method: "POST", body: {} });
      else await authedApi(`/team/invitations/${i.id}`, { method: "DELETE" });
      toast.success(
        kind === "resend" ? format(t.toasts.resent, { email: i.email }) : t.toasts.revoked,
      );
      query.refetch();
    } catch (err) {
      toast.error(errorMessage(err, dict.errors));
    }
  }

  const columns: Column<Invitation>[] = [
    {
      key: "email",
      header: t.columns.email,
      sortKey: "email",
      cell: (i) => <span dir="ltr">{i.email}</span>,
    },
    { key: "role", header: t.columns.role, sortKey: "role", cell: (i) => dict.roles[i.role] },
    { key: "status", header: t.columns.status, cell: (i) => t.status[i.status] },
    { key: "invitedBy", header: t.columns.invitedBy, cell: (i) => i.invitedBy },
    {
      key: "sent",
      header: t.columns.sent,
      sortKey: "created",
      cell: (i) => date.format(new Date(i.createdAt)),
    },
    { key: "expires", header: t.columns.expires, cell: (i) => date.format(new Date(i.expiresAt)) },
    {
      key: "actions",
      header: t.columns.actions,
      className: "w-12 text-end",
      cell: (i) =>
        i.status === "accepted" || i.status === "revoked" ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={format(t.actions.menu, { name: i.email })}
              >
                <MoreHorizontal aria-hidden className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void act(i, "resend")}>
                {t.actions.resend}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-danger" onSelect={() => void act(i, "revoke")}>
                {t.actions.revoke}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      query={query}
      rowTitle={(i) => i.email}
      getRowId={(i) => i.id}
      dict={dict.table}
      emptyTitle={t.emptyInvitations}
      toolbar={
        <Select
          aria-label={t.columns.status}
          className="h-9 w-auto"
          value={query.filters.status ?? ""}
          onChange={(e) => query.setFilter("status", e.target.value || undefined)}
        >
          <option value="">{t.filters.allStatuses}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.status[s]}
            </option>
          ))}
        </Select>
      }
    />
  );
}
