import api from "@lib/api";
import { ico } from "@lib/icon";
import { cn, copyText, isStaff, units } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { Spinner } from "@shared/spinner";
import { StatusTag } from "@shared/status-tag";
import { useManualStop } from "@shared/stop-list";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuChevronDown, LuHand, LuPlay } from "react-icons/lu";
import { isManualStop, type Reason, type StopListData, type StopListDish } from "../model/types";

const ReasonRow = ({ reason }: { reason: Reason }) => {
  if (reason.code === "manual") {
    return (
      <li className="flex items-center gap-2 text-warn">
        <LuHand {...ico} className="shrink-0" />
        <span>Остановлено вручную</span>
      </li>
    );
  }

  const label = reason.code === "expired_ingredient" ? "просрочен" : null;

  return (
    <li className="flex items-center justify-between gap-4">
      <span className="truncate">{reason.ingredientName ?? "Ингредиент"}</span>
      <StatusTag tone="danger" className="shrink-0">
        {label ?? `${reason.availableQuantity ?? 0} / ${reason.requiredQuantity ?? 0} ${reason.unit ? units[reason.unit] : ""}`}
      </StatusTag>
    </li>
  );
};

const Dish = ({ dish }: { dish: StopListDish }) => {
  const [showDetails, setShowDetails] = useState(false);
  const { user } = useAuth();
  const manualStop = useManualStop();
  const manual = isManualStop(dish);
  const canManage = user ? isStaff(user.role) : false;

  return (
    <li className="flex flex-col gap-3 px-5 py-3">
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 truncate text-sm">{dish.dishName}</p>
        {manual && <span className="shrink-0 text-xs text-warn">вручную</span>}
        {canManage && manual && (
          <button
            type="button"
            title="Вернуть в меню"
            aria-label="Вернуть в меню"
            disabled={manualStop.isPending}
            onClick={() => manualStop.mutate({ dishId: dish.dishId, stop: false })}
            className="btn btn-ghost btn-icon btn-sm"
          >
            <LuPlay {...ico} />
          </button>
        )}
        <button
          type="button"
          aria-label="Подробнее"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((prev) => !prev)}
          className="btn btn-ghost btn-icon btn-sm"
        >
          <LuChevronDown {...ico} className={cn("transition-transform", showDetails && "rotate-180")} />
        </button>
      </div>

      {showDetails && (
        <div className="flex flex-col gap-3 rounded-lg bg-sunken p-3 text-sm">
          <ul className="flex flex-col gap-2">
            {dish.reasons.map((reason, index) => (
              <ReasonRow key={index} reason={reason} />
            ))}
          </ul>
          <button
            type="button"
            onClick={() => copyText(dish.dishId)}
            className="w-fit max-w-full truncate rounded text-xs tabular-nums text-faint transition-colors hover:text-fg"
          >
            ID блюда: {dish.dishId}
          </button>
        </div>
      )}
    </li>
  );
};

export const StopList = () => {
  const [page, setPage] = useState(1);

  const { data, isPending, isError, isPlaceholderData } = useQuery({
    queryKey: ["stop-list", page],
    queryFn: async () => {
      const res = await api.get("/stop-list?page=" + page);
      return res.data as StopListData;
    },
    placeholderData: keepPreviousData,
  });

  const showLoader = useDelayedValue(isPending, { minDisplay: 300 });

  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const isEmpty = !!data && data.items.length === 0;

  return (
    <>
      <PageHeader as="h2" title="Стоп-лист" />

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
          <p className="text-sm">Стоп-лист пуст</p>
          <p className="mt-1 text-sm text-muted">Все блюда доступны к заказу</p>
        </div>
      ) : (
        <>
          <ul className={cn("max-h-96 divide-y divide-line overflow-auto transition-opacity", isPlaceholderData && "opacity-50")}>
            {data?.items.map((dish) => (
              <Dish dish={dish} key={dish.dishId} />
            ))}
          </ul>
          <Pager
            summary={`Всего: ${data?.total} ед.`}
            page={page}
            totalPages={pages}
            busy={isPlaceholderData}
            onChange={setPage}
          />
        </>
      )}
    </>
  );
};
