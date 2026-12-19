"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** A per-browser on/off preference. False while prerendering, so markup matches on hydration. */
export function useStoredFlag(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) === "1",
    () => false,
  );
  const toggle = () => {
    localStorage.setItem(key, value ? "0" : "1");
    listeners.forEach((l) => l());
  };
  return [value, toggle] as const;
}
