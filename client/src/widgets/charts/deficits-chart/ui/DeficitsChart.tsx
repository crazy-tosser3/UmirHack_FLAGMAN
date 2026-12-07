import { units } from "@lib/utils";
import { StatusTag } from "@shared/status-tag";
import dayjs from "dayjs";
import { useMemo } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartEmpty, ChartTooltip } from "../../shared";
import { AXIS_TICK, BAR, CURSOR, GRID, LEGEND_STYLE } from "../../shared/theme";
import type { Deficits } from "../model/types";

const ROW_HEIGHT = 36;

export const DeficitsChart = ({ data }: { data: Deficits }) => {
  const chartData = useMemo(
    () =>
      data.items.map((item) => ({
        name: item.ingredientName,
        deficits: item.deficitCount,
      })),
    [data.items],
  );

  const deficitsCount = data.items.reduce((sum, item) => sum + item.deficitCount, 0);

  if (data.items.length === 0) return <ChartEmpty text="За выбранный период нехватки продуктов не было" />;

  return (
    <div className="flex flex-col gap-6">
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted">
        <span>Отказов в заказах: <b className="font-medium text-fg">{deficitsCount}</b></span>
        <span>Продуктов: <b className="font-medium text-fg">{data.total}</b></span>
      </p>

      <div className="w-full" style={{ height: Math.max(chartData.length * ROW_HEIGHT + 60, 200) }}>
        <ResponsiveContainer>
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={140} interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip content={ChartTooltip} cursor={CURSOR} />
            <Legend wrapperStyle={LEGEND_STYLE} />

            <Bar dataKey="deficits" name="Отказов из-за нехватки" fill={BAR.orange} radius={[0, 4, 4, 0]} maxBarSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
        {data.items.map((item) => (
          <li key={item.ingredientId} className="flex min-w-0 flex-col gap-1 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 flex-1 truncate text-sm">{item.ingredientName}</p>
              <StatusTag tone="danger">
                не хватило {item.missingQuantity} {units[item.unit]}
              </StatusTag>
            </div>
            <span className="text-xs tabular-nums text-muted">
              Последний раз: {dayjs(item.lastDeficitAt).format("DD.MM HH:mm")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
