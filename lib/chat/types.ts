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

/** Kept with the record's notes: written there, or moved from its chat with its author. */
export type Note = Message & {
  /** Who moved it from the chat; null for one written as a note. */
  movedBy: string | null;
  removable: boolean;
};

/** A note came or went. `isNote` false: it is back in the chat. */
export type NoteChange = ChatRef & { messageId: string; isNote: boolean };

export interface ReadState {
  userId: string;
  name: string;
  lastReadAt: string;
}

export type MessagePage = Paginated<Message> & { reads: ReadState[] };

export type MessageRead = ReadState & ChatRef;

export type Typing = ChatRef & { userId: string; name: string };
