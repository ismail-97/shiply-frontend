const pad = (n: number) => String(n).padStart(2, "0");

/** The viewer's clock as an airport-style wall-clock string, `YYYY-MM-DDTHH:mm`. */
export function wallClock(date: Date): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type Timing =
  | { kind: "departed" }
  | { kind: "today"; minutes: number }
  | { kind: "tomorrow" }
  | { kind: "later"; days: number }
  | { kind: "past"; days: number };

const MINUTE = 60_000;
const DAY = 86_400_000;

/**
 * How far a flight is from the viewer. Flight times have no zone, so both sides are compared as plain
 * wall-clock values: "today" is the viewer's calendar day, which is what they prepare against.
 */
export function flightTiming(departsAt: string, now: Date): Timing {
  const nowWall = wallClock(now);
  const day = departsAt.slice(0, 10);
  const today = nowWall.slice(0, 10);
  if (day === today) {
    const minutes = Math.round((Date.parse(`${departsAt}Z`) - Date.parse(`${nowWall}Z`)) / MINUTE);
    return minutes < 0 ? { kind: "departed" } : { kind: "today", minutes };
  }
  const days = Math.round((Date.parse(`${day}T00:00Z`) - Date.parse(`${today}T00:00Z`)) / DAY);
  if (days < 0) return { kind: "past", days };
  return days === 1 ? { kind: "tomorrow" } : { kind: "later", days };
}

/** "in 3 hours", "tomorrow", "in 5 days", in the viewer's language. */
export function relativeLabel(timing: Timing, lang: string): string | null {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  switch (timing.kind) {
    case "today":
      return timing.minutes < 60
        ? rtf.format(timing.minutes, "minute")
        : rtf.format(Math.floor(timing.minutes / 60), "hour");
    case "tomorrow":
      return rtf.format(1, "day");
    case "later":
    case "past":
      return rtf.format(timing.days, "day");
    case "departed":
      return null;
  }
}

/** Share of the capacity in use, or null when there is none to measure against. */
export const loadRatio = (loadKg: number, capacityKg: number) =>
  capacityKg > 0 ? loadKg / capacityKg : null;
