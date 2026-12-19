"use client";

import type { ReactNode } from "react";
import { useSession } from "@/lib/auth/session";

/** Staff and customers share URLs but not screens. The backend enforces access either way. */
export function RoleSwitch({ staff, customer }: { staff: ReactNode; customer: ReactNode }) {
  const session = useSession();
  if (session.status !== "authenticated") return null;
  return <>{session.session.role === "customer" ? customer : staff}</>;
}
