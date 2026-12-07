import { StatusTag, type StatusTone } from "@shared/status-tag";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import relativeTime from "dayjs/plugin/relativeTime";
import { useMemo } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartEmpty, ChartTooltip } from "../../shared";
import { AXIS_TICK, BAR, CURSOR, GRID } from "../../shared/theme";
import type { ForecastCause, StockForecast } from "../model/types";

dayjs.extend(relativeTime);
dayjs.locale("ru");

const ROW_HEIGHT = 36;

const causes: Record<ForecastCause, { label: string; color: string; tone: StatusTone }> = {
  already_stopped: { label: "Уже в стопе", color: BAR.danger, tone: "danger" },
  expiry: { label: "Испортится", color: BAR.orange, tone: "warn" },
  consumption: { label: "Закончится", color: BAR.neutral, tone: "neutral" },
};

export const StockForecastChart = ({ data }: { data: StockForecast }) => {
  const atRisk = useMemo(
    () => data.items.filter((item) => item.stopAt && item.cause),
    [data.items],
  );

  const chartData = useMemo(
    () =>
      atRisk.map((item) => ({
        name: item.dishName,
        hours: Math.max(0, Math.round(dayjs(item.stopAt).diff(dayjs(), "hour", true))),
        cause: item.cause as ForecastCause,
      })),
    [atRisk],
  );

  const safeCount = data.items.length - atRisk.length;

  if (atRisk.length === 0) {
    return <ChartEmpty text={`В ближайшие ${data.horizonDays} дн. блюда не уйдут в стоп-лист`} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
        {(Object.keys(causes) as ForecastCause[]).map((cause) => (
          <span key={cause} className="flex items-center gap-2">
            <i className="size-2 rounded-sm" style={{ background: causes[cause].color }} />
            {causes[cause].label}
          </span>
        ))}
        {safeCount > 0 && <span className="tabular-nums">Без риска: {safeCount}</span>}
      </div>

      <div className="w-full" style={{ height: Math.max(chartData.length * ROW_HEIGHT + 60, 200) }}>
        <ResponsiveContainer>
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" allowDecimals={false} unit=" ч" tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={140} interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip content={ChartTooltip} cursor={CURSOR} />

            <Bar dataKey="hours" name="Часов до стоп-листа" radius={[0, 4, 4, 0]} maxBarSize={20}>
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={causes[entry.cause].color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
        {atRisk.map((item) => {
          const cause = causes[item.cause as ForecastCause];
          return (
            <li key={item.dishId} className="flex min-w-0 flex-col gap-1 px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 flex-1 truncate text-sm">{item.dishName}</p>
                <StatusTag tone={cause.tone}>
                  {item.cause === "already_stopped" ? cause.label : dayjs().to(dayjs(item.stopAt))}
                </StatusTag>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs text-muted">
                <span className="truncate">
                  {cause.label}: {item.limitingIngredient.ingredientName}
                </span>
                <span className="whitespace-nowrap tabular-nums">Порций: {item.availablePortions}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
