import { useRef, type PointerEvent } from "react";

const TRIGGER_PX = 64;
const MAX_PX = 96;
/** How far the finger must go sideways before it counts as a swipe and not a scroll. */
const LOCK_PX = 10;

interface Touch {
  x: number;
  y: number;
  /** Set once the finger has gone sideways: the page no longer scrolls with it. */
  sideways: boolean;
}

/**
 * Sliding a message toward the end of the line answers it, as in WhatsApp. Only touch counts;
 * with a mouse the reply button does the job. The message follows the finger and a hint shows
 * how close it is to letting go.
 */
export function useSwipeReply(onReply: (id: string) => void) {
  const touch = useRef<Touch | null>(null);

  const direction = () => (document.documentElement.dir === "rtl" ? -1 : 1);
  const hint = (el: HTMLElement) => el.querySelector<HTMLElement>("[data-swipe-hint]");

  function reset(el: HTMLElement) {
    touch.current = null;
    el.style.transition = "transform 150ms ease-out";
    el.style.transform = "";
    const h = hint(el);
    if (h) h.style.opacity = "0";
  }

  return (id: string) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.pointerType !== "touch") return;
      touch.current = { x: e.clientX, y: e.clientY, sideways: false };
      e.currentTarget.style.transition = "none";
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start) return;
      const dx = (e.clientX - start.x) * direction();
      const dy = e.clientY - start.y;
      if (!start.sideways) {
        if (Math.abs(dx) > LOCK_PX && Math.abs(dx) > Math.abs(dy)) start.sideways = true;
        else return;
      }
      const moved = Math.min(Math.max(dx, 0), MAX_PX);
      e.currentTarget.style.transform = `translateX(${moved * direction()}px)`;
      const h = hint(e.currentTarget);
      if (h) h.style.opacity = String(Math.min(moved / TRIGGER_PX, 1));
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const start = touch.current;
      if (!start) return;
      const dx = (e.clientX - start.x) * direction();
      reset(e.currentTarget);
      if (start.sideways && dx >= TRIGGER_PX) {
        navigator.vibrate?.(10);
        onReply(id);
      }
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      reset(e.currentTarget);
    },
  });
}
