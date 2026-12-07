import api from "@lib/api";
import type { Unit } from "@lib/types";
import { units } from "@lib/utils";
import { CreateIngredientsDialog } from "@widgets/create-ingredients-dialog";
import { useDebounce } from "@shared/hooks/use-debounce";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, CellStatus, ColumnConfig } from "@shared/table/model/types";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { StockItem, StockPage } from "../model/types";

const COLUMNS: ColumnConfig[] = [
  { label: "Название", sortable: true, sortKey: "name", align: "left" },
  { label: "Всего", sortable: true, sortKey: "total", align: "right" },
  { label: "Доступно", sortable: true, sortKey: "available", align: "right" },
  { label: "В резерве", sortable: true, sortKey: "reserved", align: "right" },
  { label: "Просрочено", sortable: true, sortKey: "expired", align: "right" },
  { label: "Ближайший срок", sortable: true, sortKey: "expiry", align: "left" },
];

const LIMIT_OPTIONS = [20, 50, 100];
const DAY_MS = 86_400_000;

const formatQuantity = (value: number, unit: Unit) =>
  `${value.toLocaleString("ru-RU")} ${units[unit] ?? unit}`;

const expiryCell = (iso: string | null): { body: string; status?: CellStatus } => {
  if (!iso) return { body: "—" };

  const days = Math.ceil((Date.parse(iso) - Date.now()) / DAY_MS);
  if (days < 0) return { body: "Просрочено", status: "low" };
  if (days === 0) return { body: "Сегодня", status: "low" };
  if (days <= 3) return { body: `Через ${days} дн.`, status: "medium" };
  return { body: `Через ${days} дн.` };
};

const transformStock = (item: StockItem): Cell[] => {
  const expiry = expiryCell(item.nearestExpiryAt);

  return [
    { body: item.name, align: "left" },
    { body: formatQuantity(item.totalQuantity, item.unit), align: "right" },
    {
      body: formatQuantity(item.availableQuantity, item.unit),
      align: "right",
      status: item.availableQuantity === 0 ? "low" : undefined,
    },
    { body: formatQuantity(item.reservedQuantity, item.unit), align: "right" },
    {
      body: formatQuantity(item.expiredQuantity, item.unit),
      align: "right",
      status: item.expiredQuantity > 0 ? "low" : undefined,
    },
    { body: expiry.body, align: "left", status: expiry.status },
  ];
};

export const StockTable = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);

  const search = useDebounce(searchInput, 300);

  const [prevFilters, setPrevFilters] = useState({ search, limit });
  if (prevFilters.search !== search || prevFilters.limit !== limit) {
    setPrevFilters({ search, limit });
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError } = useQuery<StockPage>({
    queryKey: ["stock", page, limit, search],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);

      const res = await api.get<StockPage>("/stock", { params });
      return res.data;
    },
    placeholderData: (prev) => prev,
  });

  const sortedItems = (() => {
    const items = data?.items ?? [];
    if (!sort) return items;

    const sorted = [...items].sort((a, b) => {
      let cmp = 0;
      switch (sort.key) {
        case "name":
          cmp = a.name.localeCompare(b.name, "ru");
          break;
        case "total":
          cmp = a.totalQuantity - b.totalQuantity;
          break;
        case "available":
          cmp = a.availableQuantity - b.availableQuantity;
          break;
        case "reserved":
          cmp = a.reservedQuantity - b.reservedQuantity;
          break;
        case "expired":
          cmp = a.expiredQuantity - b.expiredQuantity;
          break;
        case "expiry":
          cmp =
            (a.nearestExpiryAt ? Date.parse(a.nearestExpiryAt) : Infinity) -
            (b.nearestExpiryAt ? Date.parse(b.nearestExpiryAt) : Infinity);
          break;
      }
      return sort.direction === "asc" ? cmp : -cmp;
    });
    return sorted;
  })();

  const rows: Cell[][] = sortedItems.map(transformStock);

  const handleSort = (key: string) => {
    setSort((prev) => {
      if (prev?.key !== key) return { key, direction: "asc" };
      if (prev.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / limit)) : 1;
  const safePage = Math.min(page, totalPages);
  const showLoader = useDelayedValue(isPending && !data, { minDisplay: 300 });
  const showOverlay = isPending && Boolean(data);

  return (
    <>
      <PageHeader
        title="Складские остатки"
        meta={data ? data.total : undefined}
        actions={<CreateIngredientsDialog />}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Поиск по названию" />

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
            <Notice>Не удалось загрузить данные</Notice>
          </div>
        ) : (
          <Table columns={COLUMNS} data={rows} sort={sort ?? undefined} onSort={handleSort} />
        )}

        {showOverlay && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-surface/60">
            <Spinner />
          </div>
        )}
      </div>

      <Pager
        summary={
          data && data.total > 0
            ? `Показано ${rows.length} из ${data.total}${sort ? " · сортировка в пределах страницы" : ""}`
            : "Нет данных"
        }
        page={safePage}
        totalPages={totalPages}
        busy={!data}
        onChange={setPage}
      />
    </>
  );
};
