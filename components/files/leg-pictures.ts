import { authedApi } from "@/lib/auth/session";
import type { Paginated } from "@/lib/pagination";
import type { PictureGroup } from "./share-pictures";
import type { Attachment } from "./types";

type LegPicture = Attachment & { targetId: string; customerName: string };

/** The pictures of every shipment on a ticket leg, by customer. */
export async function loadLegPictures(legId: string, signal: AbortSignal): Promise<PictureGroup[]> {
  const groups = new Map<string, PictureGroup>();
  for (let page = 1, more = true; more; page++) {
    const { items, meta } = await authedApi<Paginated<LegPicture>>(
      `/attachments/leg-pictures?ticketLegId=${legId}&limit=100&page=${page}`,
      { signal },
    );
    for (const p of items) {
      const group = groups.get(p.targetId) ?? {
        id: p.targetId,
        name: p.customerName,
        pictures: [],
      };
      group.pictures.push(p);
      groups.set(p.targetId, group);
    }
    more = meta.hasMore;
  }
  return [...groups.values()].sort((a, b) => a.name!.localeCompare(b.name!));
}
