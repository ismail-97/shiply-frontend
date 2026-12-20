import type { Paginated } from "@/lib/pagination";

/** One chat: a shipment's or a ticket's. */
export interface ChatRef {
  targetType: "shipment" | "ticket";
  targetId: string;
}

export type Message = ChatRef & {
  id: string;
  body: string;
  author: { id: string; name: string };
  createdAt: string;
};

export interface ReadState {
  userId: string;
  name: string;
  lastReadAt: string;
}

export type MessagePage = Paginated<Message> & { reads: ReadState[] };

export type MessageRead = ReadState & ChatRef;

export type Typing = ChatRef & { userId: string; name: string };
