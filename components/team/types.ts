import type { Dictionary } from "@/app/[lang]/dictionaries";

export type TeamDict = Pick<
  Dictionary,
  "common" | "errors" | "validation" | "table" | "roles" | "team"
>;

export type Role = "owner" | "admin" | "dispatcher" | "warehouse" | "courier" | "viewer";
export const INVITABLE_ROLES = ["admin", "dispatcher", "warehouse", "courier", "viewer"] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export interface Member {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  role: Role;
  status: "active" | "suspended";
  joinedAt: string;
}

export type InvitationStatus = "pending" | "expired" | "accepted" | "revoked";
export interface Invitation {
  id: string;
  email: string;
  role: InvitableRole;
  status: InvitationStatus;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
}

/** Mirrors the backend hierarchy: nobody edits an owner; admins can't touch other admins. */
export function canManage(actorRole: string, target: Role): boolean {
  if (target === "owner") return false;
  if (actorRole === "owner") return true;
  return actorRole === "admin" && target !== "admin";
}
export const grantableRoles = (actorRole: string): readonly InvitableRole[] =>
  actorRole === "owner" ? INVITABLE_ROLES : INVITABLE_ROLES.filter((r) => r !== "admin");
