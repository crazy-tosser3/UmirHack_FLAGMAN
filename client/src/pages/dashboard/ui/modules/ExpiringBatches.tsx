import api from "@lib/api";
import { cn, units } from "@lib/utils";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Spinner } from "@shared/spinner";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);
dayjs.locale("ru");

interface ExpiringBatch {
  batchId: string;
  ingredientName: string;
  remainingQuantity: number;
  expiresAt: string;
  remainingShelfLifeSeconds: number;
  ingredientId: string;
}

const SCALE_SECONDS = 72 * 3600;
const URGENT_SECONDS = 3 * 3600;

const ExpiringBatchItem = ({ batch }: { batch: ExpiringBatch }) => {
  const expiresAt = dayjs(batch.expiresAt);
  const urgent = batch.remainingShelfLifeSeconds < URGENT_SECONDS;
  const share = Math.min(1, Math.max(0.04, batch.remainingShelfLifeSeconds / SCALE_SECONDS));

  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 flex-1 truncate text-sm">{batch.ingredientName}</p>
        <span className="whitespace-nowrap text-sm tabular-nums text-muted">
          {batch.remainingQuantity} {units["g"]}
        </span>
      </div>

      <div className="h-1 overflow-hidden rounded-full bg-sunken">
        <div
          className={cn("h-full rounded-full", urgent ? "bg-danger-dot" : "bg-warn-dot")}
          style={{ width: `${share * 100}%` }}
        />
      </div>

      <div className="flex justify-between gap-3 text-xs tabular-nums">
        <span className="truncate text-muted">до {expiresAt.format("DD.MM HH:mm")}</span>
        <span className={urgent ? "text-danger" : "text-warn"}>{dayjs().to(expiresAt)}</span>
      </div>
    </li>
  );
};

const ExpiringBatches = () => {
  const { data, isPending, isError } = useQuery({
    queryKey: ["expiring-batches"],
    queryFn: async () => {
      const res = await api.get("/stock/batches?expiryStatus=expiring&limit=15");
      return res.data;
    },
  });

  const showLoader = useDelayedValue(isPending, { minDisplay: 300 });
  const isEmpty = data?.items?.length === 0;

  return (
    <>
      <PageHeader as="h2" title="Истекают сроки" meta={data ? `${data.total} ед.` : undefined} />

      {showLoader ? (
        <div className="grid flex-1 place-items-center p-10">
          <Spinner />
        </div>
      ) : isError ? (
        <div className="p-5">
          <Notice>Не удалось загрузить данные</Notice>
        </div>
      ) : isEmpty ? (
        <div className="p-10 text-center">
          <p className="text-sm">Всё свежее</p>
          <p className="mt-1 text-sm text-muted">Нет партий с истекающим сроком годности</p>
        </div>
      ) : (
        <ul className="max-h-96 divide-y divide-line overflow-auto">
          {data?.items.map((batch: ExpiringBatch) => (
            <ExpiringBatchItem batch={batch} key={batch.batchId} />
          ))}
        </ul>
      )}
    </>
  );
};

export default ExpiringBatches;
