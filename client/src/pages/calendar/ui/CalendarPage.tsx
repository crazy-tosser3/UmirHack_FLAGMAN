import { ico } from "@lib/icon";
import { cn, isStaff } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { PageTitle } from "@shared/page-title";
import { Spinner } from "@shared/spinner";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import { useMemo, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import type { CalendarEvent, CalendarEventType } from "../model/types";
import { useCalendarEvents } from "../model/use-calendar-events";
import { DayDetails } from "./DayDetails";
import { EVENT_TYPES } from "./eventStyles";
import { MonthGrid } from "./MonthGrid";

dayjs.locale("ru");

const buildDays = (month: dayjs.Dayjs) => {
  const first = month.startOf("month");
  const start = first.subtract((first.day() + 6) % 7, "day");
  return Array.from({ length: 42 }, (_, i) => start.add(i, "day"));
};

const CalendarContent = () => {
  const [month, setMonth] = useState(() => dayjs().startOf("month"));
  const [selected, setSelected] = useState(() => dayjs().format("YYYY-MM-DD"));
  const [hidden, setHidden] = useState<Set<CalendarEventType>>(new Set());

  const days = useMemo(() => buildDays(month), [month]);
  const { events, isPending, isError } = useCalendarEvents(days[0], days[days.length - 1]);
  const showLoader = useDelayedValue(isPending, { minDisplay: 300 });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      if (hidden.has(e.type)) continue;
      const list = map.get(e.day);
      if (list) list.push(e);
      else map.set(e.day, [e]);
    }
    return map;
  }, [events, hidden]);

  const toggleType = (type: CalendarEventType) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });

  const goToMonth = (next: dayjs.Dayjs) => {
    setMonth(next.startOf("month"));
    setSelected(next.isSame(dayjs(), "month") ? dayjs().format("YYYY-MM-DD") : next.startOf("month").format("YYYY-MM-DD"));
  };

  const monthTitle = month.format("MMMM YYYY");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Предыдущий месяц"
            onClick={() => goToMonth(month.subtract(1, "month"))}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronLeft {...ico} />
          </button>
          <span className="w-40 text-center font-display text-base font-medium capitalize">{monthTitle}</span>
          <button
            type="button"
            aria-label="Следующий месяц"
            onClick={() => goToMonth(month.add(1, "month"))}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronRight {...ico} />
          </button>
          <button type="button" onClick={() => goToMonth(dayjs())} className="btn btn-ghost btn-sm">
            Сегодня
          </button>
        </div>

        <div className="flex flex-wrap gap-1 md:ml-auto">
          {EVENT_TYPES.map(({ type, label, dot }) => (
            <button
              key={type}
              type="button"
              aria-pressed={!hidden.has(type)}
              onClick={() => toggleType(type)}
              className={cn(
                "flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs transition-colors hover:bg-sunken",
                hidden.has(type) ? "text-faint line-through" : "text-muted",
              )}
            >
              <span className={cn("size-1.5 rounded-full", dot)} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative flex flex-col gap-6 p-5 lg:flex-row">
        {isError && (
          <Notice tone="warn" className="absolute inset-x-5 top-5 z-10">
            Часть данных не загрузилась, календарь может быть неполным
          </Notice>
        )}

        <section className="relative min-w-0 lg:flex-[3]">
          <MonthGrid
            month={month}
            days={days}
            eventsByDay={eventsByDay}
            selected={selected}
            onSelect={setSelected}
          />
          {showLoader && (
            <div className="absolute inset-0 grid place-items-center bg-surface/60">
              <Spinner />
            </div>
          )}
        </section>

        <aside className="flex min-h-0 flex-col lg:min-w-72 lg:flex-1 lg:border-l lg:border-line lg:pl-6">
          <DayDetails day={selected} events={eventsByDay.get(selected) ?? []} />
        </aside>
      </div>
    </>
  );
};

export const CalendarPage = () => {
  const { user } = useAuth();
  const allowed = user ? isStaff(user.role) : false;

  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <PageTitle title="Календарь" />
      <PageHeader title="Календарь сроков и поставок" />

      {allowed ? (
        <CalendarContent />
      ) : (
        <div className="p-5">
          <Notice tone="warn">Календарь доступен менеджерам и администраторам</Notice>
        </div>
      )}
    </section>
  );
};
