import api from "@lib/api";
import { cn } from "@lib/utils";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { Spinner } from "@shared/spinner";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ComponentType } from "react";

interface AnalyticsChartProps<T> {
  path: string;
  params?: Record<string, string | number | undefined>;
  Chart: ComponentType<{ data: T }>;
}

export const AnalyticsChart = <T,>({ path, params, Chart }: AnalyticsChartProps<T>) => {
  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: ["analytics", path, params],
    queryFn: async () => {
      const res = await api.get<T>("/analytics" + path, { params });
      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  const showLoader = useDelayedValue(isPending, { minDisplay: 300 });

  if (showLoader || isPending) {
    return (
      <div className="grid min-h-64 place-items-center">{showLoader && <Spinner />}</div>
    );
  }

  if (isError) return <Notice>Не удалось загрузить данные</Notice>;

  return (
    <div className={cn("transition-opacity", isFetching && "opacity-60")}>
      <Chart data={data} />
    </div>
  );
};
