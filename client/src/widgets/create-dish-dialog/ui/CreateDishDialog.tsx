import api from "@lib/api";
import { ico } from "@lib/icon";
import type { Unit } from "@lib/types";
import { units } from "@lib/utils";
import { Field } from "@shared/field";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";

interface IngredientCatalogItem {
  id: string;
  name: string;
  unit: string;
}

interface IngredientsPage {
  items: IngredientCatalogItem[];
  page: number;
  limit: number;
  total: number;
}

interface CreateDishPayload {
  name: string;
  isActive: boolean;
  ingredients: { ingredientId: string; quantity: number }[];
}

interface IngredientRow {
  ingredientId: string;
  quantity: string;
}

const EMPTY_ROW: IngredientRow = { ingredientId: "", quantity: "" };

export const CreateDishDialog = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [rows, setRows] = useState<IngredientRow[]>([EMPTY_ROW]);
  const [formError, setFormError] = useState<string | null>(null);

  const newToast = useToastStore((state) => state.newToast);

  const queryClient = useQueryClient();

  const { data: ingredients } = useQuery<IngredientsPage>({
    queryKey: ["ingredients", "catalog"],
    queryFn: async () => {
      const res = await api.get<IngredientsPage>("/ingredients", {
        params: { limit: 100 },
      });
      return res.data;
    },
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const resetForm = () => {
    setName("");
    setIsActive(true);
    setRows([EMPTY_ROW]);
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateDishPayload) => {
      const res = await api.post("/dishes", { items: [payload] });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      setOpen(false);
      resetForm();
      newToast("Блюдо добавлено", "success");
    },
    onError: () => {
      setFormError("Не удалось создать блюдо");
    },
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) resetForm();
  };

  const unitOf = (ingredientId: string) =>
    ingredients?.items.find((i) => i.id === ingredientId)?.unit as Unit;

  const updateRow = (index: number, patch: Partial<IngredientRow>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const validate = (): string | null => {
    if (name.trim().length < 2) return "Укажите название блюда (минимум 2 символа)";
    if (rows.length === 0) return "Добавьте хотя бы один ингредиент";

    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.ingredientId) return "Выберите ингредиент во всех строках состава";
      if (seen.has(row.ingredientId))
        return "Один ингредиент указан дважды - объедините строки";
      seen.add(row.ingredientId);

      const qty = Number(row.quantity);
      if (!row.quantity || Number.isNaN(qty) || qty <= 0)
        return "Количество должно быть больше нуля во всех строках";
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
      name: name.trim(),
      isActive,
      ingredients: rows.map((r) => ({
        ingredientId: r.ingredientId,
        quantity: Number(r.quantity),
      })),
    });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <LuPlus {...ico} />
        Новое блюдо
      </button>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Новое блюдо"
        description="Название, статус и состав из расчёта на одну порцию"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Field label="Название">
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Пицца Маргарита"
              className="input"
            />
          </Field>

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="size-4 cursor-pointer accent-[var(--lav-ink)]"
            />
            Блюдо активно и доступно для заказа
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm text-muted">Состав на порцию</legend>

            {rows.map((row, index) => {
              const unit = unitOf(row.ingredientId);
              return (
                <div key={index} className="flex items-center gap-2">
                  <select
                    aria-label="Ингредиент"
                    value={row.ingredientId}
                    onChange={(e) => updateRow(index, { ingredientId: e.target.value })}
                    className="input flex-1 cursor-pointer"
                  >
                    <option value="">Ингредиент</option>
                    {ingredients?.items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>

                  <input
                    aria-label="Количество"
                    type="number"
                    min={0}
                    step="any"
                    value={row.quantity}
                    onChange={(e) => updateRow(index, { quantity: e.target.value })}
                    placeholder="0"
                    className="input w-20 shrink-0 tabular-nums"
                  />

                  <span className="w-6 shrink-0 text-sm text-muted">{unit ? units[unit] : ""}</span>

                  <button
                    type="button"
                    aria-label="Удалить строку"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                    disabled={rows.length === 1}
                    className="btn btn-danger btn-icon btn-sm shrink-0"
                  >
                    <LuTrash2 {...ico} />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, EMPTY_ROW])}
              className="btn btn-ghost btn-sm w-fit"
            >
              <LuPlus {...ico} />
              Добавить ингредиент
            </button>
          </fieldset>

          {formError && <Notice>{formError}</Notice>}

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => handleOpenChange(false)}>
              Отмена
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
              {createMutation.isPending ? "Создание" : "Создать блюдо"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
