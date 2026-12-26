import type { Paginated } from "@/lib/pagination";

/** One chat: a shipment's or a ticket's. */
export interface ChatRef {
  targetType: "shipment" | "ticket";
  targetId: string;
}

export interface ChatFile {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
  /** Set for images, videos and sounds. */
  previewUrl: string | null;
}

/** The message a reply answers, in brief. */
export interface ReplyQuote {
  id: string;
  author: string;
  body: string;
  /** How many files it carries, for a message with no text. */
  files: number;
  /** A link to its first picture, when it carries one. */
  thumbnail: string | null;
}

export type Message = ChatRef & {
  id: string;
  body: string;
  files: ChatFile[];
  /** Brought in from another app: the name is the original sender's. */
  imported: boolean;
  /** The imported sender was matched to the author's account. */
  mapped: boolean;
  author: { id: string; name: string };
  replyTo: ReplyQuote | null;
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
