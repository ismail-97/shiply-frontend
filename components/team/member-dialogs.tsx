"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { authedApi } from "@/lib/auth/session";
import { errorMessage } from "@/lib/errors";
import { format } from "@/lib/i18n/format";
import { grantableRoles, type InvitableRole, type Member, type TeamDict } from "./types";

interface Props {
  dict: TeamDict;
  member: Member | null;
  onClose: () => void;
  onDone: () => void;
}

function useAction(
  dict: TeamDict,
  run: () => Promise<void>,
  onDone: () => void,
  onClose: () => void,
) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    setPending(true);
    setError(null);
    try {
      await run();
      onDone();
      onClose();
    } catch (err) {
      setError(errorMessage(err, dict.errors));
    } finally {
      setPending(false);
    }
  }
  return { pending, error, go };
}

export function RoleDialog({
  dict,
  member,
  actorRole,
  onClose,
  onDone,
}: Props & { actorRole: string }) {
  const roles = grantableRoles(actorRole);
  const [role, setRole] = useState<InvitableRole | null>(null);
  const current =
    role ??
    (member && roles.includes(member.role as InvitableRole)
      ? (member.role as InvitableRole)
      : roles[0]);
  const { pending, error, go } = useAction(
    dict,
    async () => {
      await authedApi(`/team/members/${member!.id}`, { method: "PATCH", body: { role: current } });
      toast.success(dict.team.toasts.roleChanged);
    },
    onDone,
    onClose,
  );

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      {member && (
        <DialogContent
          title={dict.team.roleDialog.title}
          description={format(dict.team.roleDialog.description, { name: member.fullName })}
        >
          <div className="flex flex-col gap-4">
            {error && <Alert>{error}</Alert>}
            <Select
              value={current}
              onChange={(e) => setRole(e.target.value as InvitableRole)}
              aria-label={dict.team.columns.role}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {dict.roles[r]}
                </option>
              ))}
            </Select>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="outline">{dict.team.cancel}</Button>
              </DialogClose>
              <Button onClick={go} loading={pending} disabled={current === member.role}>
                {dict.team.roleDialog.save}
              </Button>
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

export function RemoveDialog({
  dict,
  member,
  company,
  onClose,
  onDone,
}: Props & { company: string }) {
  const { pending, error, go } = useAction(
    dict,
    async () => {
      await authedApi(`/team/members/${member!.id}`, { method: "DELETE" });
      toast.success(format(dict.team.toasts.removed, { name: member!.fullName }));
    },
    onDone,
    onClose,
  );

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      {member && (
        <DialogContent
          title={format(dict.team.removeDialog.title, { name: member.fullName })}
          description={format(dict.team.removeDialog.body, { name: member.fullName, company })}
        >
          <div className="flex flex-col gap-4">
            {error && <Alert>{error}</Alert>}
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="outline">{dict.team.cancel}</Button>
              </DialogClose>
              <Button variant="danger" onClick={go} loading={pending}>
                {dict.team.removeDialog.confirm}
              </Button>
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
