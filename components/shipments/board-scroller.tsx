"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** How often a card held over an arrow advances the board again. */
const DRAG_REPEAT_MS = 600;

/** A horizontal strip moved by left and right arrows instead of a visible scrollbar. */
export function BoardScroller({
  leftLabel,
  rightLabel,
  children,
}: {
  leftLabel: string;
  rightLabel: string;
  children: ReactNode;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const lastStep = useRef(0);
  const [can, setCan] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    // Right-to-left strips start at the right edge and report negative offsets.
    const fromStart = Math.abs(el.scrollLeft);
    const rtl = getComputedStyle(el).direction === "rtl";
    const fromLeft = rtl ? max - fromStart : fromStart;
    const left = fromLeft > 1;
    const right = fromLeft < max - 1;
    // Runs on every scrolled frame: draw again only when an arrow comes or goes.
    setCan((was) => (was.left === left && was.right === right ? was : { left, right }));
  }, []);

  useEffect(() => {
    const observer = new ResizeObserver(measure);
    if (strip.current) observer.observe(strip.current);
    return () => observer.disconnect();
  }, [measure]);

  function step(direction: -1 | 1) {
    const el = strip.current;
    // Negative is leftwards in both text directions. Smoothness comes from CSS.
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8 });
  }

  const arrows = [
    { show: can.left, direction: -1, label: leftLabel, Icon: ChevronLeft, side: "left-1" },
    { show: can.right, direction: 1, label: rightLabel, Icon: ChevronRight, side: "right-1" },
  ] as const;

  return (
    <div className="relative">
      <div
        ref={strip}
        data-board-strip
        onScroll={measure}
        className="flex gap-3 overflow-x-auto [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {arrows.map(({ show, direction, label, Icon, side }) => (
        <button
          key={side}
          type="button"
          aria-label={label}
          onClick={() => step(direction)}
          // Dragging a card onto an arrow reaches the columns that are out of view.
          onDragOver={() => {
            if (Date.now() - lastStep.current < DRAG_REPEAT_MS) return;
            lastStep.current = Date.now();
            step(direction);
          }}
          className={cn(
            "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-background shadow-md transition-opacity hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent",
            side,
            !show && "pointer-events-none invisible opacity-0",
          )}
        >
          <Icon aria-hidden className="size-5" />
        </button>
      ))}
    </div>
  );
}
