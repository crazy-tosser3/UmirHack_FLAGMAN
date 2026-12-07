import api from "@lib/api";
import { ico } from "@lib/icon";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { Pager } from "@shared/pager";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig } from "@shared/table/model/types";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuEye } from "react-icons/lu";
import type { OrderListItem, OrdersPage, OrderStatus } from "../model/types";
import { OrderDetailsDialog } from "./OrderDetailsDialog";

const COLUMNS: ColumnConfig[] = [
  { label: "Заказ", align: "left" },
  { label: "Статус", align: "left" },
  { label: "Позиций", align: "right" },
  { label: "Принят", align: "right" },
  { label: "", align: "center" },
];

const LIMIT = 20;

const STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: "Принят",
  cancelled: "Отменён",
};

const transformOrder = (order: OrderListItem, onOpen: (id: string) => void): Cell[] => [
  { body: order.externalOrderId ?? order.id.slice(0, 8), align: "left" },
  {
    body: STATUS_LABELS[order.status] ?? order.status,
    status: order.status === "confirmed" ? "high" : "low",
    align: "left",
  },
  { body: order.itemsCount, align: "right" },
  {
    body: new Date(order.createdAt).toLocaleString("ru-RU", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
    align: "right",
  },
  {
    body: (
      <button
        type="button"
        title="Состав заказа"
        aria-label="Состав заказа"
        onClick={() => onOpen(order.id)}
        className="btn btn-ghost btn-icon btn-sm"
      >
        <LuEye {...ico} />
      </button>
    ),
    align: "center",
  },
];

export const OrdersList = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [openedId, setOpenedId] = useState<string | null>(null);

  const [prevStatus, setPrevStatus] = useState(status);
  if (prevStatus !== status) {
    setPrevStatus(status);
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError, isFetching } = useQuery<OrdersPage>({
    queryKey: ["orders", page, status],
    queryFn: async () =>
      (await api.get<OrdersPage>("/orders", {
        params: { page, limit: LIMIT, status: status || undefined },
      })).data,
    placeholderData: (prev) => prev,
  });

  const rows = (data?.items ?? []).map((order) => transformOrder(order, setOpenedId));
  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
  const safePage = Math.min(page, totalPages);
  const showLoader = useDelayedValue(isPending && !data, { minDisplay: 300 });
  const showOverlay = isFetching && Boolean(data);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <select
          aria-label="Фильтр по статусу"
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | "")}
          className="input w-auto cursor-pointer"
        >
          <option value="">Все заказы</option>
          <option value="confirmed">Принятые</option>
          <option value="cancelled">Отменённые</option>
        </select>
      </div>

      <div className="relative">
        {showLoader ? (
          <div className="grid place-items-center p-16">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="p-5">
            <Notice>Не удалось загрузить заказы</Notice>
          </div>
        ) : (
          <Table columns={COLUMNS} data={rows} />
        )}

        {showOverlay && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-surface/60">
            <Spinner />
          </div>
        )}
      </div>

      <Pager
        summary={data && data.total > 0 ? `Всего ${data.total}` : "Нет данных"}
        page={safePage}
        totalPages={totalPages}
        busy={!data}
        onChange={setPage}
      />

      <OrderDetailsDialog orderId={openedId} onClose={() => setOpenedId(null)} />
    </>
  );
};
