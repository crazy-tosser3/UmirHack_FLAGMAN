import type { CalendarEventType } from "../model/types";

export const EVENT_TYPES: { type: CalendarEventType; label: string; chip: string; dot: string }[] = [
  { type: "expired", label: "Просрочено", chip: "bg-danger-soft text-danger", dot: "bg-danger-dot" },
  { type: "expiring", label: "Истекает срок", chip: "bg-warn-soft text-warn", dot: "bg-warn-dot" },
  { type: "expiry", label: "Срок годности", chip: "bg-sunken text-fg", dot: "bg-faint" },
  { type: "supply", label: "Нужна поставка", chip: "bg-accent-soft text-accent-ink", dot: "bg-accent" },
  { type: "delivery", label: "Принята поставка", chip: "bg-ok-soft text-ok", dot: "bg-ok-dot" },
];

export const EVENT_STYLE = Object.fromEntries(EVENT_TYPES.map((t) => [t.type, t])) as Record<
  CalendarEventType,
  (typeof EVENT_TYPES)[number]
>;
