import type { Dictionary } from "@/app/[lang]/dictionaries";

export type ShellDict = Pick<Dictionary, "common" | "nav" | "shell" | "roles">;
