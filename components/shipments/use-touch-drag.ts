"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { BackendStatus } from "@/lib/shipments/types";

/** How long a finger rests on a card before it lifts. A shorter touch is a tap or a scroll. */
const HOLD_MS = 350;
/** A finger that moves this far before the card lifts is scrolling, not holding. */
const SLOP_PX = 8;
/** A lifted card near the edge of the board moves the board. */
const EDGE_PX = 56;
const SCROLL_PX = 14;

/** What may start a drag from the card: not the status menu, and no other button. */
const NOT_A_HANDLE = "select, button:not([data-card-open])";

/**
 * Moving a card by touch: hold it, then drag it onto a column. A mouse uses the browser's own
 * drag and drop; this is for fingers and pens, which have none.
 */
export function useTouchDrag({
  status,
  onDrop,
}: {
  status: BackendStatus;
  onDrop: (to: BackendStatus) => void;
}) {
  const [lifted, setLifted] = useState(false);
  const touching = useRef(false);
  const justDragged = useRef(false);
  const end = useRef<(() => void) | null>(null);
  const latest = useRef({ status, onDrop });
  useEffect(() => {
    latest.current = { status, onDrop };
  });
  useEffect(() => () => end.current?.(), []);

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    touching.current = e.pointerType !== "mouse";
    if (!touching.current || (e.target as HTMLElement).closest(NOT_A_HANDLE)) return;

    const card = e.currentTarget;
    const strip = card.closest<HTMLElement>("[data-board-strip]");
    const box = card.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY };
    let { x, y } = from;
    let dragging = false;
    let ghost: HTMLElement | null = null;
    let column: HTMLElement | null = null;
    let frame = 0;

    const place = () => {
      if (ghost) ghost.style.transform = `translate(${x - from.x}px, ${y - from.y}px) scale(1.04)`;
    };

    // Runs every frame while lifted: moves the board near its edges and lights the column below.
    const tick = () => {
      if (strip) {
        const edge = strip.getBoundingClientRect();
        if (x < edge.left + EDGE_PX) strip.scrollBy({ left: -SCROLL_PX, behavior: "instant" });
        else if (x > edge.right - EDGE_PX) strip.scrollBy({ left: SCROLL_PX, behavior: "instant" });
      }
      const under =
        document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-status]") ?? null;
      if (under !== column) {
        column?.removeAttribute("data-touch-over");
        under?.setAttribute("data-touch-over", "");
        column = under;
      }
      frame = requestAnimationFrame(tick);
    };

    const lift = () => {
      dragging = true;
      navigator.vibrate?.(25);
      ghost = card.cloneNode(true) as HTMLElement;
      Object.assign(ghost.style, {
        position: "fixed",
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        zIndex: "60",
        pointerEvents: "none",
        opacity: "0.92",
        boxShadow: "0 12px 32px rgb(0 0 0 / 0.25)",
        willChange: "transform",
      });
      ghost.removeAttribute("draggable");
      document.body.append(ghost);
      place();
      setLifted(true);
      frame = requestAnimationFrame(tick);
    };

    const timer = window.setTimeout(lift, HOLD_MS);

    const move = (ev: globalThis.PointerEvent) => {
      x = ev.clientX;
      y = ev.clientY;
      if (dragging) place();
      else if (Math.hypot(x - from.x, y - from.y) > SLOP_PX) finish(false);
    };
    // Once lifted, the finger moves the card, not the page.
    const hold = (ev: TouchEvent) => dragging && ev.cancelable && ev.preventDefault();
    const up = () => finish(true);
    const cancel = () => finish(false);

    function finish(drop: boolean) {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("touchmove", hold);
      end.current = null;
      ghost?.remove();
      column?.removeAttribute("data-touch-over");
      if (!dragging) return;
      // The click that follows a release must not open the card.
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 400);
      setLifted(false);
      const to = column?.dataset.dropStatus as BackendStatus | undefined;
      if (drop && to && to !== latest.current.status) latest.current.onDrop(to);
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("touchmove", hold, { passive: false });
    end.current = () => finish(false);
  }

  return {
    lifted,
    /** True just after a drag ends, when the browser still sends the click. */
    justDragged,
    /** True when the last touch on the card was a finger or pen. */
    touching,
    onPointerDown,
  };
}
