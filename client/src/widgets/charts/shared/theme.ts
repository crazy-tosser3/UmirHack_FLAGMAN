export const AXIS_TICK = { fill: "var(--muted)", fontSize: 12 } as const;

export const GRID = {
  strokeDasharray: "3 3",
  stroke: "var(--line-strong)",
  strokeOpacity: 0.6,
} as const;

export const CURSOR = { fill: "var(--fg)", fillOpacity: 0.05 } as const;

export const BAR = {
  neutral: "var(--bar-neutral)",
  lavender: "var(--lav)",
  accent: "var(--accent)",
  orange: "var(--accent-2)",
  danger: "var(--danger-dot)",
} as const;

export const LEGEND_STYLE = { fontSize: 13 } as const;
