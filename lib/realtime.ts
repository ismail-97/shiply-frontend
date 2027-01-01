"use client";

import { useEffect, useEffectEvent } from "react";
import { io, type Socket } from "socket.io-client";
import { getAccessToken, refreshSession } from "@/lib/auth/session";
import type { ChatRef, Message, MessageRead, NoteChange, Typing } from "@/lib/chat/types";

// Sockets connect straight to the backend: the `/api` rewrite does not carry WebSocket upgrades.
const URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:3000";

interface Events {
  /** Also fires after a reconnect, when anything may have been missed. */
  connect: void;
  "shipment:changed": { shipmentId: string };
  /** One event for a bulk change. */
  "shipments:changed": { shipmentIds: string[] };
  "message:new": Message;
  "message:read": MessageRead;
  "note:changed": NoteChange;
  typing: Typing;
}

let socket: Socket | null = null;
let users = 0;

function open(): Socket {
  const s = io(URL, {
    auth: (done) => done({ token: getAccessToken() }),
    transports: ["websocket"],
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let delay = 1000;
  const retry = (renew: boolean) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (renew) await refreshSession();
      if (socket === s) s.connect();
    }, delay);
    delay = Math.min(delay * 2, 30_000);
  };
  s.on("connect", () => {
    delay = 1000;
  });
  // The library does not retry when the server closes (token expired) or refuses the connection.
  s.on("disconnect", (reason) => {
    if (reason === "io server disconnect") retry(false);
  });
  s.on("connect_error", () => {
    if (!s.active) retry(true);
  });
  return s;
}

/** The connection is shared and lives while anything on screen listens. */
function acquire(): Socket {
  users++;
  socket ??= open();
  return socket;
}

function release() {
  if (--users > 0) return;
  socket?.close();
  socket = null;
}

export function useRealtime<E extends keyof Events>(
  event: E,
  handler: (data: Events[E]) => void,
): void {
  const onEvent = useEffectEvent(handler);
  useEffect(() => {
    const s = acquire();
    const listener = (data: Events[E]) => onEvent(data);
    s.on(event as string, listener);
    return () => {
      s.off(event as string, listener);
      release();
    };
  }, [event]);
}

/** Receive the events of one chat (typing, read receipts) while it is open. */
export function useChatRoom({ targetType, targetId }: ChatRef): { typing: () => void } {
  useEffect(() => {
    const s = acquire();
    const chat = { targetType, targetId };
    const join = () => s.emit("chat:join", chat);
    if (s.connected) join();
    s.on("connect", join);
    return () => {
      s.off("connect", join);
      s.emit("chat:leave", chat);
      release();
    };
  }, [targetType, targetId]);

  return {
    typing: () => {
      socket?.emit("chat:typing", { targetType, targetId });
    },
  };
}
