import { cn } from "@lib/utils";
import dayjs from "dayjs";
import type { CalendarEvent } from "../model/types";
import { EVENT_STYLE, EVENT_TYPES } from "./eventStyles";

export const DayDetails = ({ day, events }: { day: string; events: CalendarEvent[] }) => (
  <div className="flex min-h-0 flex-col gap-4">
    <h2 className="shrink-0 font-display text-base font-medium first-letter:uppercase">
      {dayjs(day).format("D MMMM, dddd")}
    </h2>

    {events.length === 0 ? (
      <p className="py-6 text-center text-sm text-muted">Событий нет</p>
    ) : (
      <div className="flex flex-col gap-5 overflow-auto">
        {EVENT_TYPES.map(({ type, label }) => {
          const group = events.filter((e) => e.type === type);
          if (!group.length) return null;
          return (
            <section key={type} className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 text-sm text-muted">
                <span className={cn("size-1.5 rounded-full", EVENT_STYLE[type].dot)} />
                {label}
                <span className="tabular-nums text-faint">{group.length}</span>
              </h3>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                {group.map((e) => (
                  <li key={e.id} className="flex flex-col px-3 py-2.5 text-sm">
                    <span className="truncate">{e.title}</span>
                    <span className="truncate text-xs text-muted">{e.details}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    )}
  </div>
);
