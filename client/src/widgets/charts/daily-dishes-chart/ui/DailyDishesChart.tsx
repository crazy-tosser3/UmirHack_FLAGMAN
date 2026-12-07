import { useMemo } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartEmpty, ChartTooltip } from "../../shared";
import { AXIS_TICK, BAR, CURSOR, GRID, LEGEND_STYLE } from "../../shared/theme";
import type { DailyDishes } from "../model/types";

const ROW_HEIGHT = 44;

export const DailyDishesChart = ({ data }: { data: DailyDishes }) => {
  const chartData = useMemo(
    () =>
      [...data.items]
        .sort((a, b) => b.portions - a.portions)
        .map((item) => ({
          name: item.dishName,
          portions: item.portions,
          orders: item.orders,
        })),
    [data.items],
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted">
        <span>Порций: <b className="font-medium text-fg">{data.totalPortions}</b></span>
        <span>Заказов: <b className="font-medium text-fg">{data.totalOrders}</b></span>
      </p>

      {chartData.length === 0 ? (
        <ChartEmpty text="За выбранный день продаж нет" />
      ) : (
        <div className="w-full" style={{ height: Math.max(chartData.length * ROW_HEIGHT + 60, 200) }}>
          <ResponsiveContainer>
            <BarChart data={chartData} layout="vertical" barGap={2} margin={{ left: 8, right: 16 }}>
              <CartesianGrid {...GRID} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={140} interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
              <Tooltip content={ChartTooltip} cursor={CURSOR} />
              <Legend wrapperStyle={LEGEND_STYLE} />

              <Bar dataKey="portions" name="Порций" fill={BAR.accent} radius={[0, 4, 4, 0]} maxBarSize={16} />
              <Bar dataKey="orders" name="Заказов" fill={BAR.neutral} radius={[0, 4, 4, 0]} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
