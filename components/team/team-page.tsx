"use client";

import { useState } from "react";
import { usePaginatedQuery } from "@/hooks/use-paginated-query";
import { useSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { InvitationsTable } from "./invitations-table";
import { InviteDialog } from "./invite-dialog";
import { MembersTable } from "./members-table";
import type { Invitation, Member, TeamDict } from "./types";

export function TeamPage({ lang, dict }: { lang: string; dict: TeamDict }) {
  const session = useSession();
  const [tab, setTab] = useState<"members" | "invitations">("members");
  const members = usePaginatedQuery<Member>({
    path: "/team/members",
    initialSort: { sort: "name", order: "asc" },
  });
  const invitations = usePaginatedQuery<Invitation>({
    path: "/team/invitations",
    initialSort: { sort: "created", order: "desc" },
    initialFilters: { status: "pending" },
  });
  if (session.status !== "authenticated") return null;
  const { role, user, tenant } = session.session;
  const t = dict.team;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t.title}</h1>
          <p className="text-sm text-muted">{t.subtitle}</p>
        </div>
        <InviteDialog dict={dict} actorRole={role} onDone={invitations.refetch} />
      </header>

      <div role="tablist" className="flex gap-1 border-b border-line">
        {(["members", "invitations"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-medium",
              tab === k
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground",
            )}
          >
            {t[k]}
          </button>
        ))}
      </div>

      {tab === "members" ? (
        <MembersTable
          dict={dict}
          lang={lang}
          actorRole={role}
          actorUserId={user.id}
          company={tenant.name}
          query={members}
        />
      ) : (
        <InvitationsTable dict={dict} lang={lang} query={invitations} />
      )}
    </div>
  );
}
