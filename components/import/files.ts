import { MAX_CHAT_FILE_BYTES } from "@/lib/chat/files";
import type { FileDraft, MessageDraft } from "./types";

/** A file the chat names a sender for can be a message of its own, sent by them. */
export const canGoToChat = (f: FileDraft) =>
  !!f.author && !!f.sentAt && f.size <= MAX_CHAT_FILE_BYTES;

const fileMessage = (f: FileDraft): MessageDraft => ({
  key: `file:${f.name}`,
  author: f.author!,
  sentAt: f.sentAt!,
  body: "",
  file: f.name,
});

/** The chat's text with its files in place, by time; text first within the same minute. */
export function withFileMessages(texts: MessageDraft[], files: FileDraft[]): MessageDraft[] {
  const all = [...texts, ...files.filter(canGoToChat).map(fileMessage)];
  return all
    .map((m, index) => ({ m, index }))
    .sort((a, b) => a.m.sentAt.localeCompare(b.m.sentAt) || a.index - b.index)
    .map(({ m }) => m);
}

/** A file's message is shown in the chat review only when the file goes to the conversation. */
export const isShown = (m: MessageDraft, files: FileDraft[]) =>
  !m.file || files.some((f) => f.name === m.file && f.destination === "chat");

/** Chosen for the conversation, and its message is still there. */
export const chatFiles = (messages: MessageDraft[], files: FileDraft[]) =>
  files.filter((f) => f.destination === "chat" && messages.some((m) => m.file === f.name));

/** Everything else that is not left out; a file whose message was removed falls back here. */
export const sectionFiles = (messages: MessageDraft[], files: FileDraft[]) => {
  const inChat = new Set(chatFiles(messages, files).map((f) => f.name));
  return files.filter((f) => f.destination !== "skip" && !inChat.has(f.name));
};
