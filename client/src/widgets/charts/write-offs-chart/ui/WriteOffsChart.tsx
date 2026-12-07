import type { Unit } from "@lib/types";
import { cn, units } from "@lib/utils";
import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartEmpty, ChartTooltip } from "../../shared";
import { AXIS_TICK, BAR, CURSOR, GRID, LEGEND_STYLE } from "../../shared/theme";
import type { WriteOffs } from "../model/types";

const ROW_HEIGHT = 36;

export const WriteOffsChart = ({ data }: { data: WriteOffs }) => {
  const availableUnits = useMemo(
    () => [...new Set(data.items.map((item) => item.unit))],
    [data.items],
  );
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const unit = selectedUnit && availableUnits.includes(selectedUnit)
    ? selectedUnit
    : availableUnits[0];

  const chartData = useMemo(
    () =>
      data.items
        .filter((item) => item.unit === unit)
        .sort((a, b) => b.quantity - a.quantity)
        .map((item) => ({
          name: item.ingredientName,
          unit: item.unit,
          quantity: item.quantity,
        })),
    [data.items, unit],
  );

  const batchesCount = data.items.reduce((sum, item) => sum + item.batchesCount, 0);

  if (!unit) return <ChartEmpty text="За выбранный период просрочки не было" />;

  return (
    <div className="flex flex-col gap-4">
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums text-muted">
        <span>Продуктов: <b className="font-medium text-fg">{data.total}</b></span>
        <span>Партий: <b className="font-medium text-fg">{batchesCount}</b></span>
      </p>

      {availableUnits.length > 1 && (
        <div className="flex w-fit gap-1 rounded-lg bg-sunken p-1">
          {availableUnits.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setSelectedUnit(u)}
              className={cn(
                "h-7 rounded-md px-3 text-sm transition-colors",
                u === unit ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
              )}
            >
              {units[u]}
            </button>
          ))}
        </div>
      )}

      <div className="w-full" style={{ height: Math.max(chartData.length * ROW_HEIGHT + 60, 200) }}>
        <ResponsiveContainer>
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid {...GRID} horizontal={false} />
            <XAxis type="number" unit={` ${units[unit]}`} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="name" width={140} interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <Tooltip content={ChartTooltip} cursor={CURSOR} />
            <Legend wrapperStyle={LEGEND_STYLE} />

            <Bar dataKey="quantity" name="Списано просрочки" fill={BAR.danger} radius={[0, 4, 4, 0]} maxBarSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
