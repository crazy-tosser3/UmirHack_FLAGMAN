import api from "@lib/api";
import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { useDebounce } from "@shared/hooks/use-debounce";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { Notice } from "@shared/notice";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { StatusTag } from "@shared/status-tag";
import type { Dish, DishesPage } from "@shared/table";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";
import { isManualStop, type StopListData } from "../../../ui/StopList/model/types";

interface DishAvailability {
  blocked: boolean;
  missing: { id: string; name: string }[];
}

interface DishMenuProps {
  cart: Record<string, number>;
  onAdd: (dish: Dish, excludedIngredientIds: string[]) => void;
}

export const DishMenu = ({ cart, onAdd }: DishMenuProps) => {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 300);

  const { data, isPending, isError } = useQuery<DishesPage>({
    queryKey: ["dishes", "menu", search],
    queryFn: async () =>
      (await api.get<DishesPage>("/dishes", {
        params: { active: true, limit: 100, search: search || undefined },
      })).data,
    placeholderData: (prev) => prev,
  });

  const { data: stopList } = useQuery<StopListData>({
    queryKey: ["stop-list", "all"],
    queryFn: async () => (await api.get<StopListData>("/stop-list", { params: { limit: 100 } })).data,
  });

  const availability = new Map<string, DishAvailability>();
  for (const item of stopList?.items ?? []) {
    if (item.isAvailable && !isManualStop(item)) continue;
    const missing = new Map<string, string>();
    for (const r of item.reasons) {
      if (r.code !== "manual" && r.ingredientId) missing.set(r.ingredientId, r.ingredientName ?? "ингредиент");
    }
    availability.set(item.dishId, {
      blocked: isManualStop(item) || missing.size === 0,
      missing: [...missing].map(([id, name]) => ({ id, name })),
    });
  }

  const showLoader = useDelayedValue(isPending && !data, { minDisplay: 300 });

  const handleAdd = (dish: Dish) => {
    const info = availability.get(dish.id);
    const recipeIds = new Set(dish.ingredients.map((i) => i.ingredientId));
    onAdd(dish, info ? info.missing.map((m) => m.id).filter((id) => recipeIds.has(id)) : []);
  };

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Поиск блюда" className="flex-none" />

      <div className="max-h-[32rem] min-h-48 overflow-auto">
        {showLoader ? (
          <div className="grid h-48 place-items-center">
            <Spinner />
          </div>
        ) : isError ? (
          <Notice>Не удалось загрузить меню</Notice>
        ) : data && data.items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted">Ничего не найдено</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data?.items.map((dish) => {
              const info = availability.get(dish.id);
              const count = cart[dish.id] ?? 0;
              const partial = info && !info.blocked;
              return (
                <li key={dish.id}>
                  <button
                    type="button"
                    disabled={info?.blocked}
                    title={partial ? `Нет в наличии: ${info.missing.map((m) => m.name).join(", ")}` : undefined}
                    onClick={() => handleAdd(dish)}
                    className={cn(
                      "flex h-full w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
                      partial && "border-warn-dot",
                      count > 0 && "border-accent bg-accent-soft hover:bg-accent-soft",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{dish.name}</span>
                      {partial ? (
                        <span className="block truncate text-xs text-warn">
                          без: {info.missing.map((m) => m.name.toLowerCase()).join(", ")}
                        </span>
                      ) : (
                        <span className="block truncate text-xs text-muted">
                          {dish.ingredients.map((i) => i.ingredientName).join(", ")}
                        </span>
                      )}
                    </span>
                    {info?.blocked ? (
                      <StatusTag tone="danger" className="shrink-0">Стоп</StatusTag>
                    ) : count > 0 ? (
                      <span className="shrink-0 text-sm tabular-nums text-accent-ink">× {count}</span>
                    ) : (
                      <LuPlus {...ico} className="shrink-0 text-faint" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
