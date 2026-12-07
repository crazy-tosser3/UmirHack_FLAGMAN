import api from "@lib/api";
import { formatDateTime, units } from "@lib/utils";
import { useIngredientsCatalog } from "@shared/hooks/use-ingredients-catalog";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { Spinner } from "@shared/spinner";
import { useQuery } from "@tanstack/react-query";
import type { Delivery } from "../model/types";

interface DeliveryDetailsDialogProps {
  deliveryId: string | null;
  onClose: () => void;
}

export const DeliveryDetailsDialog = ({ deliveryId, onClose }: DeliveryDetailsDialogProps) => {
  const open = deliveryId !== null;

  const { data, isPending, isError } = useQuery<Delivery>({
    queryKey: ["deliveries", "details", deliveryId],
    queryFn: async () => (await api.get<Delivery>(`/deliveries/${deliveryId}`)).data,
    enabled: open,
  });

  const { data: ingredients } = useIngredientsCatalog(open);
  const ingredientOf = (id: string) => ingredients?.find((i) => i.id === id);

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={`Поставка ${data?.deliveryNumber ?? ""}`}
      description={data ? `Принята ${formatDateTime(data.receivedAt)}` : "Состав поставки"}
    >
      {isPending ? (
        <div className="grid place-items-center p-6">
          <Spinner />
        </div>
      ) : isError ? (
        <Notice>Не удалось загрузить поставку</Notice>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
          {data.items.map((item) => {
            const ingredient = ingredientOf(item.ingredientId);
            const unit = ingredient ? units[ingredient.unit] : "";
            return (
              <li key={item.batchId} className="flex flex-col gap-1 px-4 py-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="truncate">{ingredient?.name ?? "Ингредиент"}</span>
                  <span className="shrink-0 tabular-nums">
                    {item.receivedQuantity} {unit}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-xs text-muted">
                  <span>Годен до {formatDateTime(item.expiresAt)}</span>
                  <span className="shrink-0 tabular-nums">
                    Осталось {item.remainingQuantity} {unit}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
};
