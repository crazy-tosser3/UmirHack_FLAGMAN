import api from "@lib/api";
import { ico } from "@lib/icon";
import type { Unit } from "@lib/types";
import { units } from "@lib/utils";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuPlus, LuTrash2 } from "react-icons/lu";

interface IngredientRow {
  name: string;
  unit: Unit;
}

interface CreateIngredientsPayload {
  items: IngredientRow[];
}

interface CreatedIngredient {
  id: string;
  name: string;
  unit: Unit;
}

interface CreateIngredientsResponse {
  items: CreatedIngredient[];
  page: number;
  limit: number;
  total: number;
}

const EMPTY_ROW: IngredientRow = { name: "", unit: "g" };

export const CreateIngredientsDialog = () => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<IngredientRow[]>([EMPTY_ROW]);
  const [formError, setFormError] = useState<string | null>(null);

  const newToast = useToastStore((state) => state.newToast);

  const queryClient = useQueryClient();

  const resetForm = () => {
    setRows([EMPTY_ROW]);
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreateIngredientsPayload) => {
      const res = await api.post<CreateIngredientsResponse>("/ingredients", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ingredients"] });
      setOpen(false);
      resetForm();
      newToast("Ингредиенты добавлены", "success");
    },
    onError: () => {
      setFormError("Не удалось добавить ингредиенты");
    },
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) resetForm();
  };

  const updateRow = (index: number, patch: Partial<IngredientRow>) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const validate = (): string | null => {
    if (rows.length === 0) return "Добавьте хотя бы один ингредиент";

    const seen = new Set<string>();
    for (const row of rows) {
      const name = row.name.trim();
      if (name.length < 2) return "Название каждого ингредиента - минимум 2 символа";

      const key = name.toLowerCase();
      if (seen.has(key)) return `Дубликат в форме: «${name}»`;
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
      items: rows.map((r) => ({ name: r.name.trim(), unit: r.unit })),
    });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <LuPlus {...ico} />
        Добавить ингредиенты
      </button>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        size="sm"
        title="Новые ингредиенты"
        description="Можно добавить несколько позиций за один раз"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm text-muted">Название и единица измерения</legend>

            {rows.map((row, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  autoFocus={index === 0}
                  aria-label="Название"
                  type="text"
                  value={row.name}
                  onChange={(e) => updateRow(index, { name: e.target.value })}
                  placeholder="Моцарелла"
                  className="input flex-1"
                />

                <select
                  aria-label="Единица измерения"
                  value={row.unit}
                  onChange={(e) => updateRow(index, { unit: e.target.value as Unit })}
                  className="input w-20 shrink-0 cursor-pointer"
                >
                  {(Object.keys(units) as Unit[]).map((u) => (
                    <option key={u} value={u}>
                      {units[u]}
                    </option>
                  ))}
                </select>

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
            ))}

            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, EMPTY_ROW])}
              className="btn btn-ghost btn-sm w-fit"
            >
              <LuPlus {...ico} />
              Добавить ещё
            </button>
          </fieldset>

          {formError && <Notice>{formError}</Notice>}

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => handleOpenChange(false)}>
              Отмена
            </button>
            <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
              {createMutation.isPending
                ? "Сохранение"
                : rows.length === 1
                  ? "Добавить"
                  : `Добавить (${rows.length})`}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
