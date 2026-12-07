import { cn } from "@lib/utils";
import dayjs, { type Dayjs } from "dayjs";
import type { CalendarEvent } from "../model/types";
import { EVENT_STYLE } from "./eventStyles";

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MAX_CHIPS = 3;

interface MonthGridProps {
  month: Dayjs;
  days: Dayjs[];
  eventsByDay: Map<string, CalendarEvent[]>;
  selected: string;
  onSelect: (day: string) => void;
}

export const MonthGrid = ({ month, days, eventsByDay, selected, onSelect }: MonthGridProps) => {
  const today = dayjs().format("YYYY-MM-DD");

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-faint">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = day.format("YYYY-MM-DD");
          const events = eventsByDay.get(key) ?? [];
          const inMonth = day.month() === month.month();

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              className={cn(
                "flex min-h-14 min-w-0 flex-col gap-1 rounded-lg border p-1.5 text-left transition-colors hover:bg-sunken md:min-h-24",
                inMonth ? "border-line" : "border-transparent opacity-40",
                key === selected && "border-lav-ink bg-lav-soft hover:bg-lav-soft",
              )}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-xs tabular-nums",
                  key === today && "bg-fg text-surface",
                )}
              >
                {day.date()}
              </span>

              <div className="flex flex-wrap gap-0.5 md:hidden">
                {events.slice(0, 6).map((e) => (
                  <span key={e.id} className={cn("size-1.5 rounded-full", EVENT_STYLE[e.type].dot)} />
                ))}
              </div>

              <div className="hidden min-w-0 flex-col gap-0.5 md:flex">
                {events.slice(0, MAX_CHIPS).map((e) => (
                  <span
                    key={e.id}
                    className={cn("truncate rounded px-1 text-[11px] leading-4", EVENT_STYLE[e.type].chip)}
                  >
                    {e.title}
                  </span>
                ))}
                {events.length > MAX_CHIPS && (
                  <span className="px-1 text-[11px] text-muted">ещё {events.length - MAX_CHIPS}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
