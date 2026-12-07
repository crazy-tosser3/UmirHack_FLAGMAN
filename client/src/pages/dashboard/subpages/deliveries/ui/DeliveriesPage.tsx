import api from "@lib/api";
import { ico } from "@lib/icon";
import { useDebounce } from "@shared/hooks/use-debounce";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig } from "@shared/table/model/types";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuEye, LuPlus } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import type { DeliveriesList, DeliveryListItem } from "../model/types";
import { DeliveryDetailsDialog } from "./DeliveryDetailsDialog";

const COLUMNS: ColumnConfig[] = [
  { label: "Номер", align: "left" },
  { label: "Принята", align: "left" },
  { label: "Статус", align: "left" },
  { label: "Позиций", align: "right" },
  { label: "", align: "center" },
];

const LIMIT_OPTIONS = [20, 50, 100];

const STATUS_LABELS: Record<string, string> = {
  accepted: "Принята",
};

export const DeliveriesPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [openedId, setOpenedId] = useState<string | null>(null);

  const search = useDebounce(searchInput, 300);

  const [prevFilters, setPrevFilters] = useState({ search, limit });
  if (prevFilters.search !== search || prevFilters.limit !== limit) {
    setPrevFilters({ search, limit });
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError, isFetching } = useQuery<DeliveriesList>({
    queryKey: ["deliveries", page, limit, search],
    queryFn: async () =>
      (await api.get<DeliveriesList>("/deliveries", {
        params: { page, limit, search: search || undefined },
      })).data,
    placeholderData: (prev) => prev,
  });

  const transformDelivery = (delivery: DeliveryListItem): Cell[] => [
    { body: delivery.deliveryNumber, align: "left" },
    {
      body: new Date(delivery.receivedAt).toLocaleString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      align: "left",
    },
    {
      body: STATUS_LABELS[delivery.status.toLowerCase()] ?? delivery.status,
      status: "high",
      align: "left",
    },
    { body: delivery.itemsCount, align: "right" },
    {
      body: (
        <button
          type="button"
          title="Состав поставки"
          aria-label="Состав поставки"
          onClick={() => setOpenedId(delivery.id)}
          className="btn btn-ghost btn-icon btn-sm"
        >
          <LuEye {...ico} />
        </button>
      ),
      align: "center",
    },
  ];

  const rows = (data?.items ?? []).map(transformDelivery);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / limit)) : 1;
  const safePage = Math.min(page, totalPages);
  const showLoader = useDelayedValue(isPending && !data, { minDisplay: 300 });
  const showOverlay = isFetching && Boolean(data);

  return (
    <>
      <PageHeader
        title="Поставки"
        meta={data ? data.total : undefined}
        actions={
          <NavLink to="/dashboard/deliveries/new" className="btn btn-primary btn-sm">
            <LuPlus {...ico} />
            Новая поставка
          </NavLink>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Поиск по номеру поставки" />

        <select
          aria-label="Записей на странице"
          value={limit}
          onChange={(e) => setLimit(Number(e.target.value))}
          className="input w-auto cursor-pointer"
        >
          {LIMIT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} на странице
            </option>
          ))}
        </select>
      </div>

      <div className="relative">
        {showLoader ? (
          <div className="grid place-items-center p-16">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="p-5">
            <Notice>Не удалось загрузить поставки</Notice>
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
        summary={data && data.total > 0 ? `Показано ${rows.length} из ${data.total}` : "Нет данных"}
        page={safePage}
        totalPages={totalPages}
        busy={!data}
        onChange={setPage}
      />

      <DeliveryDetailsDialog deliveryId={openedId} onClose={() => setOpenedId(null)} />
    </>
  );
};
