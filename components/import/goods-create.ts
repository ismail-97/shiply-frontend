import type { ItemRow } from "@/components/shipments/item-rows";
import { authedApi } from "@/lib/auth/session";
import type { PriceUnit } from "@/lib/money/types";
import type { Paginated } from "@/lib/pagination";
import { sectionFiles } from "./files";
import { importChat, uploadKept } from "./shared";
import type { FileDraft, MessageDraft, Senders } from "./types";

export interface Adjustment {
  key: string;
  label: string;
  /** Major units; negative for a discount. */
  amount: string;
  /** What the chat wrote, when it was in another currency and still has to be converted. */
  written: string;
}

export interface GoodsDraft {
  customerId: string | null;
  customerName: string;
  phone: string;
  legId: string;
  legLabel: string;
  /** Set when this customer already has a shipment on the flight: its items and price are kept. */
  shipmentId: string | null;
  items: ItemRow[];
  currency: string;
  rate: string;
  unit: PriceUnit;
  adjustments: Adjustment[];
  files: FileDraft[];
  messages: MessageDraft[];
  senders: Senders;
}

/** What has been made so far, so that trying again never makes it twice. */
export interface GoodsProgress {
  customerId?: string;
  shipmentId?: string;
  priced?: boolean;
  files: string[];
  /** The chat files already uploaded, by file name. */
  chatFiles: Record<string, string>;
  chat?: boolean;
}

export type GoodsStep = "customer" | "shipment" | "price" | "files" | "chat";

export async function findShipment(customerId: string, legId: string): Promise<string | null> {
  const query = `customerId=${customerId}&ticketLegId=${legId}&archived=active&limit=1`;
  const found = await authedApi<Paginated<{ id: string }>>(`/shipments?${query}`);
  return found.items[0]?.id ?? null;
}

export async function createShipment(
  draft: GoodsDraft,
  factor: number,
  done: GoodsProgress,
  onStep: (step: GoodsStep) => void,
  uploadFailed: string,
): Promise<void> {
  const minor = (value: string) => Math.round(Number(value) * factor);

  onStep("customer");
  done.customerId ??=
    draft.customerId ??
    (
      await authedApi<{ id: string }>("/customers", {
        body: {
          name: draft.customerName.trim(),
          ...(draft.phone.trim() && { phones: [{ number: draft.phone.trim() }] }),
        },
      })
    ).id;

  onStep("shipment");
  done.shipmentId ??= draft.shipmentId ?? undefined;
  if (!done.shipmentId) {
    const contacts = await authedApi<{
      addresses: { id: string; isDefault: boolean }[];
      phones: { id: string; isDefault: boolean }[];
    }>(`/customers/${done.customerId}`);
    done.shipmentId = (
      await authedApi<{ id: string }>("/shipments", {
        body: {
          customerId: done.customerId,
          ticketLegId: draft.legId,
          addressId: contacts.addresses.find((a) => a.isDefault)?.id ?? null,
          phoneId: contacts.phones.find((p) => p.isDefault)?.id ?? null,
          items: draft.items.map((i) => ({
            categoryId: i.categoryId,
            description: i.description.trim() || null,
            quantity: Number(i.quantity),
            weightKg: Math.round(Number(i.weightKg) * 100) / 100,
          })),
        },
      })
    ).id;
  }
  const shipmentId = done.shipmentId;

  onStep("price");
  if (!draft.shipmentId && !done.priced && (draft.rate !== "" || draft.adjustments.length)) {
    const categories = [...new Set(draft.items.map((i) => i.categoryId))];
    await authedApi(`/shipments/${shipmentId}/pricing`, {
      method: "PUT",
      body: {
        currency: draft.currency,
        overrides:
          draft.rate === ""
            ? []
            : categories.map((categoryId) => ({
                categoryId,
                unit: draft.unit,
                amount: minor(draft.rate),
              })),
        adjustments: draft.adjustments.map((a) => ({
          label: a.label.trim(),
          amount: minor(a.amount),
        })),
      },
    });
    done.priced = true;
  }

  onStep("files");
  await uploadKept(
    "shipment",
    shipmentId,
    sectionFiles(draft.messages, draft.files),
    done.files,
    uploadFailed,
  );

  onStep("chat");
  if (!done.chat) {
    const chat = { targetType: "shipment", targetId: shipmentId } as const;
    await importChat(chat, draft, done.chatFiles, uploadFailed);
    done.chat = true;
  }
}
