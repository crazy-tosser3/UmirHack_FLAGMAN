import { ico } from "@lib/icon";
import { useMediaQuery } from "@shared/hooks/use-media-query";
import { useMemo, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import {
  Bar, BarChart, CartesianGrid, Legend,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartEmpty, ChartTooltip } from "../../shared";
import { AXIS_TICK, BAR, CURSOR, GRID, LEGEND_STYLE } from "../../shared/theme";
import type { SupplyForecast } from "../model/types";

const compactNumber = new Intl.NumberFormat("ru-RU", { notation: "compact", maximumFractionDigits: 1 });

export const SupplyForecastChart = ({ data }: { data: SupplyForecast }) => {
  const pageSize = useMediaQuery("(min-width: 900px)") ? 6 : 1;
  const [page, setPage] = useState(0);

  const sortedItems = useMemo(
    () => [...data.items].sort((a, b) => b.suggestedQuantity - a.suggestedQuantity),
    [data.items],
  );

  const totalPages = Math.ceil(sortedItems.length / pageSize);
  const safePage = Math.max(0, Math.min(page, totalPages - 1));

  const paginatedItems = useMemo(() => {
    const start = safePage * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, safePage, pageSize]);

  const chartData = useMemo(
    () =>
      paginatedItems.map((item) => ({
        name: item.ingredientName,
        unit: item.unit,
        available: Math.round(item.availableQuantity),
        required: Math.round(item.dailyConsumption * data.coverDays),
        suggested: Math.round(item.suggestedQuantity),
      })),
    [paginatedItems, data.coverDays],
  );

  if (data.items.length === 0) return <ChartEmpty text="Закупать ничего не нужно" />;

  return (
    <div className="flex flex-col gap-4">
      <div className="h-80 w-full">
        <ResponsiveContainer>
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid {...GRID} vertical={false} />
            <XAxis dataKey="name" interval={0} tick={AXIS_TICK} tickLine={false} axisLine={false} />
            <YAxis
              width={56}
              tickFormatter={(value: number) => compactNumber.format(value)}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={ChartTooltip} cursor={CURSOR} />
            <Legend wrapperStyle={LEGEND_STYLE} />

            <Bar dataKey="available" name="В наличии" fill={BAR.neutral} radius={[4, 4, 0, 0]} maxBarSize={40} />
            <Bar dataKey="required" name={`Нужно на ${data.coverDays} дн.`} fill={BAR.lavender} radius={[4, 4, 0, 0]} maxBarSize={40} />
            <Bar dataKey="suggested" name="Рекомендуется закупить" fill={BAR.accent} radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Предыдущая страница"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronLeft {...ico} />
          </button>

          <span className="text-sm tabular-nums text-muted">
            {safePage + 1} / {totalPages}
          </span>

          <button
            type="button"
            aria-label="Следующая страница"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage === totalPages - 1}
            className="btn btn-secondary btn-icon btn-sm"
          >
            <LuChevronRight {...ico} />
          </button>
        </div>
      )}
    </div>
  );
};
