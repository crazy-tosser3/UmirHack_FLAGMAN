import api from "@lib/api";
import { isStaff, units } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { useDebounce } from "@shared/hooks/use-debounce";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig, Dish, DishesPage, SortDirection } from "@shared/table";
import { CreateDishDialog } from "@widgets/create-dish-dialog";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StopToggle } from "./StopToggle";

const COLUMNS: ColumnConfig[] = [
  { label: "Название", sortable: true, sortKey: "name", align: "left" },
  { label: "Статус", sortable: true, sortKey: "isActive", align: "left" },
  { label: "Ингредиентов", sortable: true, sortKey: "ingredients", align: "right" },
  { label: "Состав", sortable: false, align: "left" },
];

const STOP_COLUMN: ColumnConfig = { label: "Стоп", align: "center" };

const LIMIT_OPTIONS = [20, 50, 100];

const transformDish = (dish: Dish): Cell[] => [
  { body: dish.name, align: "left" },
  {
    body: dish.isActive ? "Активно" : "Неактивно",
    status: dish.isActive ? "high" : "low",
    align: "left",
  },
  { body: dish.ingredients.length, align: "right" },
  {
    body: dish.ingredients
      .map((i) => `${i.ingredientName} (${i.quantity} ${units[i.unit]})`)
      .join(", "),
    align: "left",
  },
];

export const DishesTable = () => {
  const { user } = useAuth();
  const canManageStop = user ? isStaff(user.role) : false;

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "true" | "false">("all");
  const [sort, setSort] = useState<{ key: string; direction: SortDirection } | null>(null);

  const search = useDebounce(searchInput, 300);

  const [prevFilters, setPrevFilters] = useState({ search, activeFilter, limit });
  if (
    prevFilters.search !== search ||
    prevFilters.activeFilter !== activeFilter ||
    prevFilters.limit !== limit
  ) {
    setPrevFilters({ search, activeFilter, limit });
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError } = useQuery<DishesPage>({
    queryKey: ["dishes", page, limit, search, activeFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);
      if (activeFilter !== "all") params.set("active", activeFilter);

      const res = await api.get<DishesPage>("/dishes", { params });
      return res.data;
    },
    placeholderData: (prev) => prev,
  });

  const { data: manualStops } = useQuery({
    queryKey: ["stop-list", "manual"],
    queryFn: async () =>
      (await api.get<{ items: { dishId: string }[] }>("/stop-list", {
        params: { reason: "manual", limit: 100 },
      })).data,
    enabled: canManageStop,
  });

  const manualIds = new Set(manualStops?.items.map((d) => d.dishId) ?? []);

  const sortedItems = (() => {
    const items = data?.items ?? [];
    if (!sort) return items;

    const sorted = [...items].sort((a, b) => {
      let cmp = 0;
      switch (sort.key) {
        case "name":
          cmp = a.name.localeCompare(b.name, "ru");
          break;
        case "isActive":
          cmp = Number(a.isActive) - Number(b.isActive);
          break;
        case "ingredients":
          cmp = a.ingredients.length - b.ingredients.length;
          break;
      }
      return sort.direction === "asc" ? cmp : -cmp;
    });
    return sorted;
  })();

  const columns = canManageStop ? [...COLUMNS, STOP_COLUMN] : COLUMNS;
  const rows: Cell[][] = sortedItems.map((dish) =>
    canManageStop
      ? [...transformDish(dish), { body: <StopToggle dishId={dish.id} stopped={manualIds.has(dish.id)} />, align: "center" }]
      : transformDish(dish),
  );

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
        title="Блюда"
        meta={data ? data.total : undefined}
        actions={user?.role !== "employee" ? <CreateDishDialog /> : undefined}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Поиск по названию" />

        <select
          aria-label="Фильтр по статусу"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value as typeof activeFilter)}
          className="input w-auto cursor-pointer"
        >
          <option value="all">Все блюда</option>
          <option value="true">Только активные</option>
          <option value="false">Неактивные</option>
        </select>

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
          <Table columns={columns} data={rows} sort={sort ?? undefined} onSort={handleSort} />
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
