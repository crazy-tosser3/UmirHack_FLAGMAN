import api from "@lib/api";
import { ico } from "@lib/icon";
import type { ApiErrorBody } from "@lib/types";
import { apiErrorCode, apiErrorMessage, cn, formatDateTime, isStaff, randomId, units } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { Field } from "@shared/field";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { StatusTag } from "@shared/status-tag";
import type { Dish } from "@shared/table";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { LuArrowRight, LuMinus, LuPlus, LuSlidersHorizontal, LuTrash2 } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import type {
  CatalogIngredient,
  CreateOrderPayload,
  InsufficientStockDetail,
  Order,
} from "../../orders/model/types";
import { DishMenu } from "./DishMenu";

interface CartLine {
  key: string;
  dish: Dish;
  quantity: number;
  excluded: string[];
}

const MAX_QUANTITY = 1000;
const MAX_EXCLUDED = 50;

const lineKey = (dishId: string, excluded: string[]) => `${dishId}|${[...excluded].sort().join(",")}`;

const mergeLine = (lines: CartLine[], line: CartLine): CartLine[] => {
  const existing = lines.find((l) => l.key === line.key);
  if (!existing) return [...lines, line];
  return lines.map((l) =>
    l.key === line.key ? { ...l, quantity: Math.min(MAX_QUANTITY, l.quantity + line.quantity) } : l,
  );
};
const INVALIDATE_KEYS = ["orders", "stock", "stop-list", "hot-offers", "expiring-batches", "analytics"];

const shortageDetails = (err: unknown): InsufficientStockDetail[] => {
  if (apiErrorCode(err) !== "INSUFFICIENT_STOCK" || !isAxiosError<ApiErrorBody>(err)) return [];
  const details = err.response?.data?.error?.details;
  return Array.isArray(details) ? (details as InsufficientStockDetail[]) : [];
};

export const CreateOrderPage = () => {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [externalId, setExternalId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [shortage, setShortage] = useState<InsufficientStockDetail[]>([]);
  const [idempotencyKey, setIdempotencyKey] = useState(() => randomId());
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  const { data: ingredients } = useQuery<{ items: CatalogIngredient[] }>({
    queryKey: ["ingredients", "catalog"],
    queryFn: async () =>
      (await api.get<{ items: CatalogIngredient[] }>("/ingredients", { params: { limit: 100 } })).data,
    enabled: shortage.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  const ingredientName = (id: string) =>
    ingredients?.items.find((i) => i.id === id)?.name ?? "Ингредиент";

  const clearErrors = () => {
    setFormError(null);
    setShortage([]);
  };

  const resetCart = () => {
    setLines([]);
    setExternalId("");
    clearErrors();
    setEditingKey(null);
    setIdempotencyKey(randomId());
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateOrderPayload) =>
      (await api.post<Order>("/orders", payload, {
        headers: { "Idempotency-Key": idempotencyKey },
      })).data,
    onSuccess: (order) => {
      INVALIDATE_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      newToast("Заказ принят", "success");
      setLastOrder(order);
      resetCart();
    },
    onError: (err) => {
      setShortage(shortageDetails(err));
      setFormError(apiErrorMessage(err, "Не удалось принять заказ"));
      if (apiErrorCode(err) !== undefined) setIdempotencyKey(randomId());
    },
  });

  const addDish = (dish: Dish, excluded: string[]) => {
    clearErrors();
    setLines((prev) => mergeLine(prev, { key: lineKey(dish.id, excluded), dish, quantity: 1, excluded }));
  };

  const setQuantity = (key: string, quantity: number) => {
    clearErrors();
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.key !== key)
        : prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l)),
    );
  };

  const toggleExcluded = (line: CartLine, ingredientId: string) => {
    const isExcluded = line.excluded.includes(ingredientId);
    const excluded = isExcluded
      ? line.excluded.filter((id) => id !== ingredientId)
      : [...line.excluded, ingredientId];

    if (!isExcluded && excluded.length >= line.dish.ingredients.length) {
      newToast("Нельзя убрать из блюда все ингредиенты", "error");
      return;
    }
    if (excluded.length > MAX_EXCLUDED) {
      newToast(`Можно исключить не больше ${MAX_EXCLUDED} ингредиентов`, "error");
      return;
    }

    clearErrors();
    const key = lineKey(line.dish.id, excluded);
    setLines((prev) => mergeLine(prev.filter((l) => l.key !== line.key), { ...line, key, excluded }));
    setEditingKey(key);
  };

  const ingredientNameIn = (dish: Dish, id: string) =>
    dish.ingredients.find((i) => i.ingredientId === id)?.ingredientName ?? "ингредиент";

  const cart = lines.reduce<Record<string, number>>((acc, l) => {
    acc[l.dish.id] = (acc[l.dish.id] ?? 0) + l.quantity;
    return acc;
  }, {});
  const totalPortions = lines.reduce((sum, l) => sum + l.quantity, 0);

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    clearErrors();
    if (lines.length === 0) {
      setFormError("Добавьте хотя бы одно блюдо");
      return;
    }

    createMutation.mutate({
      externalOrderId: externalId.trim() || undefined,
      items: lines.map((l) => ({
        dishId: l.dish.id,
        quantity: l.quantity,
        ...(l.excluded.length ? { excludedIngredientIds: l.excluded } : {}),
      })),
    });
  };

  return (
    <>
      <PageHeader title="Новый заказ" />

      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section>
          <DishMenu cart={cart} onAdd={addDish} />
        </section>

        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-4 lg:border-l lg:border-line lg:pl-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-medium">Состав заказа</h2>
            {lines.length > 0 && (
              <button type="button" onClick={resetCart} className="btn btn-ghost btn-sm hover:text-danger">
                Очистить
              </button>
            )}
          </div>

          <div className="max-h-96 min-h-32 overflow-auto rounded-lg border border-line">
            {lines.length === 0 ? (
              <p className="grid h-32 place-items-center p-6 text-center text-sm text-muted">
                Выберите блюда из меню
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {lines.map((line) => {
                  const { key, dish, quantity, excluded } = line;
                  const editing = editingKey === key;
                  return (
                    <li key={key} className="flex flex-col gap-3 px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{dish.name}</span>
                          {excluded.length > 0 && (
                            <span className="block truncate text-xs text-warn">
                              без: {excluded.map((id) => ingredientNameIn(dish, id).toLowerCase()).join(", ")}
                            </span>
                          )}
                        </span>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            title="Изменить состав"
                            aria-label="Изменить состав"
                            onClick={() => setEditingKey(editing ? null : key)}
                            className={cn(
                              "btn btn-ghost btn-icon btn-sm",
                              (editing || excluded.length > 0) && "bg-lav-soft text-lav-ink",
                            )}
                          >
                            <LuSlidersHorizontal {...ico} />
                          </button>
                          <button
                            type="button"
                            aria-label="Уменьшить"
                            onClick={() => setQuantity(key, quantity - 1)}
                            className="btn btn-ghost btn-icon btn-sm"
                          >
                            <LuMinus {...ico} />
                          </button>
                          <input
                            type="number"
                            aria-label="Количество"
                            min={1}
                            max={MAX_QUANTITY}
                            value={quantity}
                            onChange={(e) => setQuantity(key, Math.floor(Number(e.target.value)) || 1)}
                            className="input h-8 w-14 px-1 text-center tabular-nums"
                          />
                          <button
                            type="button"
                            aria-label="Увеличить"
                            onClick={() => setQuantity(key, quantity + 1)}
                            disabled={quantity >= MAX_QUANTITY}
                            className="btn btn-ghost btn-icon btn-sm"
                          >
                            <LuPlus {...ico} />
                          </button>
                          <button
                            type="button"
                            aria-label="Удалить"
                            onClick={() => setQuantity(key, 0)}
                            className="btn btn-danger btn-icon btn-sm"
                          >
                            <LuTrash2 {...ico} />
                          </button>
                        </div>
                      </div>

                      {editing && (
                        <div className="flex flex-col gap-2">
                          <span className="text-xs text-muted">Нажмите на ингредиент, чтобы убрать его из блюда</span>
                          <div className="flex flex-wrap gap-1.5">
                            {dish.ingredients.map((ing) => {
                              const off = excluded.includes(ing.ingredientId);
                              return (
                                <button
                                  key={ing.ingredientId}
                                  type="button"
                                  onClick={() => toggleExcluded(line, ing.ingredientId)}
                                  className={cn(
                                    "rounded-md border px-2 py-1 text-xs transition-colors",
                                    off
                                      ? "border-warn-dot bg-warn-soft text-warn line-through"
                                      : "border-line-strong hover:bg-sunken",
                                  )}
                                >
                                  {ing.ingredientName}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Field label="Номер заказа (необязательно)">
            <input
              type="text"
              maxLength={100}
              value={externalId}
              onChange={(e) => setExternalId(e.target.value)}
              placeholder="POS-000123"
              className="input"
            />
          </Field>

          {formError && (
            <Notice>
              <p>{formError}</p>
              {shortage.length > 0 && (
                <ul className="mt-2 flex flex-col gap-1">
                  {shortage.map((s) => (
                    <li key={s.ingredientId} className="flex justify-between gap-4">
                      <span className="truncate">{ingredientName(s.ingredientId)}</span>
                      <span className="shrink-0 tabular-nums">
                        не хватает {s.missingQuantity} {units[s.unit] ?? s.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Notice>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm tabular-nums text-muted">
              Позиций: {lines.length} · порций: {totalPortions}
            </span>
            <button
              type="submit"
              disabled={createMutation.isPending || lines.length === 0}
              className="btn btn-primary"
            >
              {createMutation.isPending ? "Отправка" : "Принять заказ"}
            </button>
          </div>

          {lastOrder && (
            <div className="flex flex-col gap-3 rounded-lg border border-line bg-sunken p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusTag tone="ok" className="text-sm text-fg">
                  Принят {lastOrder.externalOrderId ?? lastOrder.id.slice(0, 8)}
                </StatusTag>
                <span className="text-xs tabular-nums text-muted">{formatDateTime(lastOrder.createdAt)}</span>
              </div>
              <ul className="flex flex-col gap-1.5">
                {lastOrder.items.map((item, index) => (
                  <li key={`${item.dishId}-${index}`} className="flex justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block truncate">{item.dishName}</span>
                      {item.excludedIngredients && item.excludedIngredients.length > 0 && (
                        <span className="block truncate text-xs text-warn">
                          без: {item.excludedIngredients.map((e) => e.ingredientName.toLowerCase()).join(", ")}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
              {user && isStaff(user.role) && (
                <NavLink to="/dashboard/orders" className="inline-flex w-fit items-center gap-1.5 text-muted transition-colors hover:text-fg">
                  Все заказы
                  <LuArrowRight {...ico} />
                </NavLink>
              )}
            </div>
          )}
        </form>
      </div>
    </>
  );
};
