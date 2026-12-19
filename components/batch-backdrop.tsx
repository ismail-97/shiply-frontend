const COLS = 3;
const ROWS = 5;
const CELL_W = 300;
const CELL_H = 250;
const COUNTS = [3, 2, 4, 3, 4, 2, 3, 4, 2, 3, 2, 4, 3, 2, 4];

/**
 * Light decoration behind the form: numbered batches (dashed groups) each holding a few items (boxes).
 * It fades out behind the form so the text stays readable.
 */
export function BatchBackdrop({ label }: { label: string }) {
  const groups = Array.from({ length: COLS * ROWS }, (_, i) => {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    return {
      n: i + 1,
      x: col * CELL_W + (row % 2 ? 90 : 20),
      y: row * CELL_H + 30,
      items: COUNTS[i % COUNTS.length],
    };
  });

  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${COLS * CELL_W + 90} ${ROWS * CELL_H + 40}`}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 hidden size-full text-accent lg:block"
    >
      <defs>
        <filter id="bb-shadow-lg" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="8"
            floodColor="currentColor"
            floodOpacity="0.3"
          />
        </filter>
        <filter id="bb-shadow" x="-40%" y="-40%" width="180%" height="190%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="3.5"
            floodColor="currentColor"
            floodOpacity="0.45"
          />
        </filter>
        {/* Fades the drawing out behind the form so the text stays clean; full strength toward the edges. */}
        <radialGradient id="bb-soft" cx="50%" cy="50%" r="62%">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.2" stopColor="#000" />
          <stop offset="0.55" stopColor="#fff" />
        </radialGradient>
        <mask id="bb-mask" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#bb-soft)" />
        </mask>
      </defs>

      <g mask="url(#bb-mask)" fill="none" stroke="currentColor" strokeWidth="1.5">
        {groups.map((g) => (
          <g key={g.n} transform={`translate(${g.x} ${g.y})`} opacity="0.4">
            <rect
              width="230"
              height="150"
              rx="18"
              strokeDasharray="6 6"
              fill="#fff"
              fillOpacity="0.85"
              filter="url(#bb-shadow-lg)"
            />
            <text
              x="20"
              y="34"
              fill="currentColor"
              stroke="none"
              fontSize="14"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              {label} {String(g.n).padStart(2, "0")}
            </text>
            {Array.from({ length: g.items }, (_, k) => (
              <rect
                key={k}
                x={20 + k * 40}
                y="70"
                width="28"
                height="28"
                rx="7"
                fill="currentColor"
                fillOpacity="0.22"
                filter="url(#bb-shadow)"
              />
            ))}
            <rect
              x="20"
              y="114"
              width={g.items * 40 - 12}
              height="5"
              rx="2.5"
              fill="currentColor"
              fillOpacity="0.2"
              stroke="none"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
