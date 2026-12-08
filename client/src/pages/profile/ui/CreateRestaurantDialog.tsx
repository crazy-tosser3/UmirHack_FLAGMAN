import api from "@lib/api";
import { ico } from "@lib/icon";
import type { RestaurantSummary } from "@lib/types";
import { apiErrorMessage } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { Field } from "@shared/field";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";

export const CreateRestaurantDialog = () => {
  const { switchRestaurant } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (restaurantName: string) =>
      (await api.post<RestaurantSummary>("/restaurants", { name: restaurantName })).data,
    onSuccess: async (restaurant) => {
      setOpen(false);
      setName("");
      await switchRestaurant(restaurant.id);
    },
    onError: (err) => setError(apiErrorMessage(err, "Не удалось создать ресторан")),
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setError(null);
      setName("");
    }
  };

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    setError(null);
    mutation.mutate(name.trim());
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary btn-sm">
        <LuPlus {...ico} />
        Создать ресторан
      </button>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        size="sm"
        title="Новый ресторан"
        description="Вы станете его администратором и сразу переключитесь в него"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Field label="Название ресторана">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={150}
              autoFocus
              placeholder="Например, «Пятница» на Садовой"
              className="input"
            />
          </Field>

          {error && <Notice>{error}</Notice>}

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => handleOpenChange(false)}>
              Отмена
            </button>
            <button type="submit" disabled={mutation.isPending} className="btn btn-primary">
              {mutation.isPending ? "Создание" : "Создать"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
