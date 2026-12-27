"use client";

import { useEffect, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Area } from "@/lib/files/edit-picture";
import { format } from "@/lib/i18n/format";
import type { FilesDict } from "./types";

/** The smallest part that can be kept, as a fraction of each side. */
const SMALLEST = 0.05;
const KEY_STEP = 0.02;

const CORNERS = [
  { right: false, bottom: false, cursor: "nwse-resize" },
  { right: true, bottom: false, cursor: "nesw-resize" },
  { right: false, bottom: true, cursor: "nesw-resize" },
  { right: true, bottom: true, cursor: "nwse-resize" },
];
type Corner = (typeof CORNERS)[number];

const clamp = (value: number, from: number, to: number) => Math.min(Math.max(value, from), to);

function move(a: Area, dx: number, dy: number): Area {
  return { ...a, x: clamp(a.x + dx, 0, 1 - a.width), y: clamp(a.y + dy, 0, 1 - a.height) };
}

function resize(a: Area, corner: Corner, dx: number, dy: number): Area {
  let [left, top, right, bottom] = [a.x, a.y, a.x + a.width, a.y + a.height];
  if (corner.right) right = clamp(right + dx, left + SMALLEST, 1);
  else left = clamp(left + dx, 0, right - SMALLEST);
  if (corner.bottom) bottom = clamp(bottom + dy, top + SMALLEST, 1);
  else top = clamp(top + dy, 0, bottom - SMALLEST);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Lies over a picture on show: drag the box to move it, a corner to size it. Arrow keys work too. */
export function CropBox({
  t,
  picture,
  area,
  onChange,
}: {
  t: FilesDict["files"];
  picture: HTMLImageElement;
  area: Area;
  onChange: (area: Area) => void;
}) {
  const [place, setPlace] = useState({ left: 0, top: 0, width: 0, height: 0 });
  useEffect(() => {
    const observer = new ResizeObserver(() =>
      setPlace({
        left: picture.offsetLeft,
        top: picture.offsetTop,
        width: picture.offsetWidth,
        height: picture.offsetHeight,
      }),
    );
    observer.observe(picture);
    // The picture can also shift without changing size, as its window does.
    observer.observe(picture.offsetParent ?? picture);
    return () => observer.disconnect();
  }, [picture]);

  const handle = (change: (from: Area, dx: number, dy: number) => Area) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      e.stopPropagation();
      const target = e.currentTarget;
      const { pointerId, clientX, clientY } = e;
      target.setPointerCapture(pointerId);
      const drag = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const dx = (ev.clientX - clientX) / place.width;
        const dy = (ev.clientY - clientY) / place.height;
        onChange(change(area, dx, dy));
      };
      const stop = () => {
        target.removeEventListener("pointermove", drag);
        target.removeEventListener("lostpointercapture", stop);
      };
      target.addEventListener("pointermove", drag);
      target.addEventListener("lostpointercapture", stop);
    },
    onKeyDown: (e: KeyboardEvent) => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
        e.key
      ];
      if (!by) return;
      e.preventDefault();
      e.stopPropagation();
      onChange(change(area, by[0] * KEY_STEP, by[1] * KEY_STEP));
    },
  });

  return (
    // Measured on screen, so left stays left in every language.
    <div dir="ltr" className="absolute touch-none overflow-hidden" style={place}>
      <div
        className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] outline-2 -outline-offset-2 outline-white"
        style={{
          left: `${area.x * 100}%`,
          top: `${area.y * 100}%`,
          width: `${area.width * 100}%`,
          height: `${area.height * 100}%`,
        }}
      >
        <button
          type="button"
          aria-label={t.cropArea}
          className="absolute inset-0 cursor-move touch-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent"
          {...handle(move)}
        />
        {CORNERS.map((c, i) => (
          <button
            key={i}
            type="button"
            aria-label={format(t.cropCorner, { n: i + 1 })}
            className="group absolute size-9 touch-none outline-none"
            style={{
              cursor: c.cursor,
              [c.right ? "right" : "left"]: 0,
              [c.bottom ? "bottom" : "top"]: 0,
            }}
            {...handle((from, dx, dy) => resize(from, c, dx, dy))}
          >
            <span
              className="absolute size-4 rounded-sm bg-white shadow group-focus-visible:bg-accent"
              style={{ [c.right ? "right" : "left"]: 0, [c.bottom ? "bottom" : "top"]: 0 }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
