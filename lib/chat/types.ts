import type { Paginated } from "@/lib/pagination";

export interface Message {
  id: string;
  shipmentId: string;
  body: string;
  author: { id: string; name: string };
  createdAt: string;
}

export interface ReadState {
  userId: string;
  name: string;
  lastReadAt: string;
}

export type MessagePage = Paginated<Message> & { reads: ReadState[] };

export type MessageRead = ReadState & { shipmentId: string };

export interface Typing {
  shipmentId: string;
  userId: string;
  name: string;
}
