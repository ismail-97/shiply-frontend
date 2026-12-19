import type { Dictionary } from "@/app/[lang]/dictionaries";

export type MasterDict = Pick<Dictionary, "common" | "errors" | "validation" | "table" | "master">;

export type ArchivedView = "active" | "archived" | "all";

export interface Archivable {
  id: string;
  name: string;
  archivedAt: string | null;
}

export interface PhoneItem {
  number: string;
  label: string | null;
  isWhatsapp: boolean;
  isDefault: boolean;
}

export interface AddressItem {
  label: string | null;
  countryCode: string;
  city: string | null;
  line: string;
  notes: string | null;
  isDefault: boolean;
}

/** Roles that may change master data (the backend enforces it too). */
export const canEditMasterData = (role: string) => role === "owner" || role === "admin";
