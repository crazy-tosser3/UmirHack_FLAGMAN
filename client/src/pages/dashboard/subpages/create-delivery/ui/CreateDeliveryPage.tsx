import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage, formatDateTime, randomId, units } from "@lib/utils";
import { Field } from "@shared/field";
import { useIngredientsCatalog } from "@shared/hooks/use-ingredients-catalog";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { StatusTag } from "@shared/status-tag";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { LuArrowRight, LuPlus, LuTrash2 } from "react-icons/lu";
import { NavLink, useSearchParams } from "react-router-dom";
import type { SupplyPlan } from "@pages/dashboard/subpages/supplier";
import type { CreateDeliveryPayload, Delivery } from "../../deliveries/model/types";

interface DeliveryRow {
  key: string;
  ingredientId: string;
  quantity: string;
  expiresOn: string;
}

const INVALIDATE_KEYS = [
  "deliveries",
  "stock",
  "expiring-batches",
  "stop-list",
  "hot-offers",
  "analytics",
  "supply-plans",
  "supply-plans-staff",
  "supply-plan",
];

const newRow = (): DeliveryRow => ({
  key: randomId(),
  ingredientId: "",
  quantity: "",
  expiresOn: dayjs().add(7, "day").format("YYYY-MM-DD"),
});

const nowLocal = () => dayjs().format("YYYY-MM-DDTHH:mm");

const defaultNumber = () => `DLV-${dayjs().format("YYYYMMDD-HHmm")}`;

const endOfDayIso = (date: string) => dayjs(date).endOf("day").toISOString();

export const CreateDeliveryPage = () => {
  const [deliveryNumber, setDeliveryNumber] = useState(defaultNumber);
  const [receivedAt, setReceivedAt] = useState(nowLocal);
  const [rows, setRows] = useState<DeliveryRow[]>(() => [newRow()]);
  const [formError, setFormError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => randomId());
  const [lastDelivery, setLastDelivery] = useState<Delivery | null>(null);

  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);
  const { data: ingredients, isPending: ingredientsPending } = useIngredientsCatalog();

  const [searchParams] = useSearchParams();
  const planId = searchParams.get("plan");
  const { data: plan } = useQuery<SupplyPlan>({
    queryKey: ["supply-plan", planId],
    queryFn: async () => (await api.get<SupplyPlan>(`/supply-plans/${planId}`)).data,
    enabled: Boolean(planId),
  });

  const [prefilledPlanId, setPrefilledPlanId] = useState<string | null>(null);
  if (plan && plan.id !== prefilledPlanId) {
    setPrefilledPlanId(plan.id);
    setDeliveryNumber(plan.planNumber);
    setRows(
      plan.items.map((item) => ({
        key: randomId(),
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
        expiresOn: dayjs().add(7, "day").format("YYYY-MM-DD"),
      })),
    );
  }

  const ingredientOf = (id: string) => ingredients?.find((i) => i.id === id);

  const resetForm = () => {
    setDeliveryNumber(defaultNumber());
    setReceivedAt(nowLocal());
    setRows([newRow()]);
    setFormError(null);
    setIdempotencyKey(randomId());
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateDeliveryPayload) =>
      (await api.post<Delivery>("/deliveries", payload, {
        headers: { "Idempotency-Key": idempotencyKey },
      })).data,
    onSuccess: (delivery) => {
      INVALIDATE_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
      newToast(`Поставка ${delivery.deliveryNumber} принята`, "success");
      setLastDelivery(delivery);
      resetForm();
    },
    onError: (err) => {
      setFormError(apiErrorMessage(err, "Не удалось принять поставку"));
      setIdempotencyKey(randomId());
    },
  });

  const updateRow = (key: string, patch: Partial<DeliveryRow>) => {
    setFormError(null);
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };

  const validate = (): string | null => {
    if (!deliveryNumber.trim()) return "Укажите номер поставки";
    if (!receivedAt) return "Укажите дату приёмки";
    if (dayjs(receivedAt).isAfter(dayjs().add(1, "minute"))) return "Дата приёмки не может быть в будущем";

    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.ingredientId) return "Выберите ингредиент во всех строках";
      const qty = Number(row.quantity);
      if (!row.quantity || Number.isNaN(qty) || qty <= 0) return "Количество должно быть больше нуля";
      if (!row.expiresOn) return "Укажите срок годности во всех строках";
      if (!dayjs(row.expiresOn).endOf("day").isAfter(dayjs())) return "Срок годности уже истёк";
      const key = `${row.ingredientId}:${row.expiresOn}`;
      if (seen.has(key)) return "Одна и та же партия указана дважды - объедините строки";
      seen.add(key);
    }
    return null;
  };

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    const error = validate();
    if (error) {
      setFormError(error);
      return;
    }

    createMutation.mutate({
      deliveryNumber: deliveryNumber.trim(),
      receivedAt: dayjs(receivedAt).toISOString(),
      supplyPlanId: prefilledPlanId ?? undefined,
      items: rows.map((r) => ({
        ingredientId: r.ingredientId,
        quantity: Number(r.quantity),
        expiresAt: endOfDayIso(r.expiresOn),
      })),
    });
  };

  return (
    <>
      <PageHeader title="Новая поставка" />

      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-5">
        {plan && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-line bg-sunken px-4 py-3 text-sm">
            <StatusTag tone="warn">Заявка поставщика</StatusTag>
            <span>{plan.supplierName}</span>
            <span className="text-muted">{formatDateTime(plan.plannedAt)}</span>
            {plan.comment && <span className="text-muted">· {plan.comment}</span>}
          </div>
        )}

        <div className="flex flex-col gap-4 sm:flex-row">
          <Field label="Номер поставки" className="flex-1">
            <input
              type="text"
              maxLength={100}
              value={deliveryNumber}
              onChange={(e) => setDeliveryNumber(e.target.value)}
              className="input tabular-nums"
            />
          </Field>
          <Field label="Принята" className="flex-1">
            <input
              type="datetime-local"
              value={receivedAt}
              max={nowLocal()}
              onChange={(e) => setReceivedAt(e.target.value)}
              className="input cursor-pointer tabular-nums"
            />
          </Field>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-muted">Партии</legend>

          <div className="hidden grid-cols-[1fr_9rem_10rem_2rem] gap-2 px-1 text-xs text-faint md:grid">
            <span>Ингредиент</span>
            <span>Количество</span>
            <span>Годен до</span>
            <span />
          </div>

          {rows.map((row) => {
            const unit = ingredientOf(row.ingredientId)?.unit;
            return (
              <div
                key={row.key}
                className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border border-line p-3 md:grid-cols-[1fr_9rem_10rem_2rem] md:border-0 md:p-0"
              >
                <select
                  aria-label="Ингредиент"
                  value={row.ingredientId}
                  onChange={(e) => updateRow(row.key, { ingredientId: e.target.value })}
                  disabled={ingredientsPending}
                  className="input col-span-2 cursor-pointer md:col-span-1"
                >
                  <option value="">{ingredientsPending ? "Загрузка" : "Ингредиент"}</option>
                  {ingredients?.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <input
                    aria-label="Количество"
                    type="number"
                    min={0}
                    step="any"
                    value={row.quantity}
                    onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                    placeholder="0"
                    className="input tabular-nums"
                  />
                  <span className="w-6 shrink-0 text-sm text-muted">{unit ? units[unit] : ""}</span>
                </div>

                <input
                  aria-label="Годен до"
                  type="date"
                  value={row.expiresOn}
                  min={dayjs().format("YYYY-MM-DD")}
                  onChange={(e) => updateRow(row.key, { expiresOn: e.target.value })}
                  className="input cursor-pointer tabular-nums"
                />

                <button
                  type="button"
                  aria-label="Удалить партию"
                  onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                  disabled={rows.length === 1}
                  className="btn btn-danger btn-icon btn-sm"
                >
                  <LuTrash2 {...ico} />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, newRow()])}
            className="btn btn-ghost btn-sm w-fit"
          >
            <LuPlus {...ico} />
            Добавить партию
          </button>
        </fieldset>

        {formError && <Notice>{formError}</Notice>}

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm tabular-nums text-muted">Партий: {rows.length}</span>
          <div className="flex gap-2">
            <button type="button" onClick={resetForm} className="btn btn-secondary">
              Очистить
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
              {createMutation.isPending ? "Отправка" : "Принять поставку"}
            </button>
          </div>
        </div>

        {lastDelivery && (
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-sunken p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusTag tone="ok" className="text-sm text-fg">
                Принята {lastDelivery.deliveryNumber}
              </StatusTag>
              <span className="text-xs tabular-nums text-muted">{formatDateTime(lastDelivery.receivedAt)}</span>
            </div>
            <ul className="flex flex-col gap-1.5">
              {lastDelivery.items.map((item) => {
                const ingredient = ingredientOf(item.ingredientId);
                return (
                  <li key={item.batchId} className="flex justify-between gap-4">
                    <span className="truncate">{ingredient?.name ?? "Ингредиент"}</span>
                    <span className="shrink-0 tabular-nums">
                      {item.receivedQuantity} {ingredient ? units[ingredient.unit] : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            <NavLink to="/dashboard/deliveries" className="inline-flex w-fit items-center gap-1.5 text-muted transition-colors hover:text-fg">
              Все поставки
              <LuArrowRight {...ico} />
            </NavLink>
          </div>
        )}
      </form>
    </>
  );
};
