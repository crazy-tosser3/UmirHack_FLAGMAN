import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage, randomId, units } from "@lib/utils";
import { Field } from "@shared/field";
import { useIngredientsCatalog } from "@shared/hooks/use-ingredients-catalog";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useState } from "react";
import { LuArrowLeft, LuPlus, LuTrash2 } from "react-icons/lu";
import { NavLink, useNavigate } from "react-router-dom";
import type { CreateSupplyPlanPayload, SupplyPlan } from "../model/types";

interface PlanRow {
  key: string;
  ingredientId: string;
  quantity: string;
}

const newRow = (): PlanRow => ({ key: randomId(), ingredientId: "", quantity: "" });

const nowLocal = () => dayjs().format("YYYY-MM-DDTHH:mm");

const defaultPlannedAt = () => dayjs().add(1, "day").hour(9).minute(0).format("YYYY-MM-DDTHH:mm");

export const CreatePlanPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);
  const { data: ingredients, isPending: ingredientsPending } = useIngredientsCatalog();

  const [plannedAt, setPlannedAt] = useState(defaultPlannedAt);
  const [comment, setComment] = useState("");
  const [rows, setRows] = useState<PlanRow[]>(() => [newRow()]);
  const [formError, setFormError] = useState<string | null>(null);

  const ingredientOf = (id: string) => ingredients?.find((i) => i.id === id);

  const updateRow = (key: string, patch: Partial<PlanRow>) => {
    setFormError(null);
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateSupplyPlanPayload) =>
      (await api.post<SupplyPlan>("/supply/plans", payload)).data,
    onSuccess: (plan) => {
      queryClient.invalidateQueries({ queryKey: ["supply-plans"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plans-staff"] });
      newToast(`Заявка ${plan.planNumber} отправлена`, "success");
      navigate("/dashboard/supplier/plans");
    },
    onError: (err) => setFormError(apiErrorMessage(err, "Не удалось отправить заявку")),
  });

  const validate = (): string | null => {
    if (!plannedAt) return "Укажите дату поставки";
    if (!dayjs(plannedAt).isAfter(dayjs())) return "Дата поставки должна быть в будущем";

    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.ingredientId) return "Выберите ингредиент во всех строках";
      if (seen.has(row.ingredientId)) return "Один ингредиент указан дважды — объедините строки";
      seen.add(row.ingredientId);

      const qty = Number(row.quantity);
      if (!row.quantity || Number.isNaN(qty) || qty <= 0) return "Количество должно быть больше нуля";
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
      plannedAt: dayjs(plannedAt).toISOString(),
      comment: comment.trim() || undefined,
      items: rows.map((r) => ({ ingredientId: r.ingredientId, quantity: Number(r.quantity) })),
    });
  };

  return (
    <>
      <PageHeader title="Новая заявка" />

      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-5">
        <p className="text-sm text-muted">Номер заявки присвоится автоматически после отправки.</p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Field label="Когда привезёте" className="flex-1">
            <input
              type="datetime-local"
              value={plannedAt}
              min={nowLocal()}
              onChange={(e) => {
                setPlannedAt(e.target.value);
                setFormError(null);
              }}
              className="input cursor-pointer tabular-nums"
            />
          </Field>

          <Field label="Комментарий" hint="Необязательно" className="flex-[2]">
            <input
              type="text"
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Например: привезём до обеда"
              className="input"
            />
          </Field>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-muted">Что привезёте</legend>

          <div className="hidden grid-cols-[1fr_10rem_2rem] gap-2 px-1 text-xs text-faint md:grid">
            <span>Ингредиент</span>
            <span>Количество</span>
            <span />
          </div>

          {rows.map((row) => {
            const unit = ingredientOf(row.ingredientId)?.unit;
            return (
              <div
                key={row.key}
                className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg border border-line p-3 md:grid-cols-[1fr_10rem_2rem] md:border-0 md:p-0"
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

                <button
                  type="button"
                  aria-label="Удалить строку"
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
            Добавить ингредиент
          </button>
        </fieldset>

        {formError && <Notice>{formError}</Notice>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <NavLink
            to="/dashboard/supplier/plans"
            className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
          >
            <LuArrowLeft {...ico} />
            Мои заявки
          </NavLink>

          <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
            {createMutation.isPending ? "Отправка" : "Отправить заявку"}
          </button>
        </div>
      </form>
    </>
  );
};
