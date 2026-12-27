import { authedApi } from "@/lib/auth/session";
import { formatLocalDay } from "@/lib/dates";
import type { Paginated } from "@/lib/pagination";
import type { Pictures } from "./share-pictures";
import type { Attachment } from "./types";

/** More would be slow to look through, and no customer is sent that many. */
const MOST_PICTURES = 1000;

interface ShipmentPictures {
  shipmentId: string;
  customerName: string;
  flightNumber: string;
  departsAt: string;
  pictures: Attachment[];
}

/** The pictures of the shipments that match the filters of the shipment list, by shipment. */
export async function loadShipmentPictures(
  filters: Record<string, string>,
  signal: AbortSignal,
  /** Names the flight too, when the shipments may be on several: needs the screen's language. */
  lang?: string,
): Promise<Pictures> {
  const groups: Pictures["groups"] = [];
  let count = 0;
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ ...filters, limit: "20", page: String(page) });
    const { items, meta } = await authedApi<Paginated<ShipmentPictures>>(
      `/attachments/shipment-pictures?${params}`,
      { signal },
    );
    for (const s of items) {
      const flight = lang ? [s.flightNumber, formatLocalDay(s.departsAt, lang)] : [];
      const name = [s.customerName, ...flight].join(" · ");
      groups.push({ id: s.shipmentId, name, pictures: s.pictures });
      count += s.pictures.length;
    }
    if (!meta.hasMore || count >= MOST_PICTURES) return { groups, total: meta.total };
  }
}
