import { authedApi } from "@/lib/auth/session";
import type { BackendStatus } from "@/lib/shipments/types";

export async function changeStatus(id: string, status: BackendStatus) {
  await authedApi(`/shipments/${id}/status`, { method: "PATCH", body: { status } });
}
