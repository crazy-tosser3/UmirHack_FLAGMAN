import { PageHeader } from "@shared/page-header";
import { DailyDishesChart } from "@widgets/charts/daily-dishes-chart";
import { DailyIngredientsChart } from "@widgets/charts/daily-ingredients-chart";
import { DeficitsChart } from "@widgets/charts/deficits-chart";
import { StockForecastChart } from "@widgets/charts/stock-forecast-chart";
import { SupplyForecastChart } from "@widgets/charts/supply-forecast-chart";
import { WriteOffsChart } from "@widgets/charts/write-offs-chart";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { useState } from "react";
import { AnalyticsChart } from "./AnalyticsChart";

interface Filters {
  date: string;
  from: string;
}

interface Variant {
  label: string;
  withDate?: boolean;
  withPeriod?: boolean;
  render: (filters: Filters) => ReactNode;
}

const variants = {
  supply: {
    label: "Следует закупить",
    render: () => <AnalyticsChart path="/supply-suggestions" Chart={SupplyForecastChart} />,
  },
  dishes: {
    label: "Продано блюд",
    withDate: true,
    render: ({ date }) => (
      <AnalyticsChart path="/daily/dishes" params={{ date }} Chart={DailyDishesChart} />
    ),
  },
  ingredients: {
    label: "Потрачено ингредиентов",
    withDate: true,
    render: ({ date }) => (
      <AnalyticsChart path="/daily/ingredients" params={{ date }} Chart={DailyIngredientsChart} />
    ),
  },
  forecast: {
    label: "Прогноз стоп-листа",
    render: () => (
      <AnalyticsChart path="/stock-forecast" params={{ limit: 100 }} Chart={StockForecastChart} />
    ),
  },
  writeOffs: {
    label: "Списано просрочки",
    withPeriod: true,
    render: ({ from }) => (
      <AnalyticsChart path="/write-offs" params={{ from, limit: 100 }} Chart={WriteOffsChart} />
    ),
  },
  deficits: {
    label: "Нехватка продуктов",
    withPeriod: true,
    render: ({ from }) => (
      <AnalyticsChart path="/deficits" params={{ from, limit: 100 }} Chart={DeficitsChart} />
    ),
  },
} satisfies Record<string, Variant>;

type VariantId = keyof typeof variants;

const variantIds = Object.keys(variants) as VariantId[];

const isVariantId = (value: string): value is VariantId => value in variants;

const periods = [
  { days: 1, label: "За сегодня" },
  { days: 7, label: "За неделю" },
  { days: 30, label: "За 30 дней" },
];

export const AnalyticsPage = () => {
  const [variantId, setVariantId] = useState<VariantId>("supply");
  const [date, setDate] = useState(() => dayjs().format("YYYY-MM-DD"));
  const [days, setDays] = useState(7);

  const variant: Variant = variants[variantId];
  const from = dayjs().subtract(days - 1, "day").startOf("day").toISOString();

  return (
    <>
      <PageHeader title="Аналитика" />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <select
          aria-label="Отчёт"
          value={variantId}
          onChange={(e) => isVariantId(e.target.value) && setVariantId(e.target.value)}
          className="input w-auto cursor-pointer"
        >
          {variantIds.map((id) => (
            <option value={id} key={id}>
              {variants[id].label}
            </option>
          ))}
        </select>

        {variant.withDate && (
          <input
            type="date"
            aria-label="Дата"
            value={date}
            max={dayjs().format("YYYY-MM-DD")}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="input w-auto cursor-pointer tabular-nums"
          />
        )}

        {variant.withPeriod && (
          <select
            aria-label="Период"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="input w-auto cursor-pointer"
          >
            {periods.map((period) => (
              <option value={period.days} key={period.days}>
                {period.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div key={variantId} className="animate-fade-in min-w-0 p-5">
        {variant.render({ date, from })}
      </div>
    </>
  );
};
