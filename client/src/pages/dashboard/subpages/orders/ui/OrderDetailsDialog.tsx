import api from "@lib/api";
import { formatDateTime, units } from "@lib/utils";
import { useIngredientsCatalog } from "@shared/hooks/use-ingredients-catalog";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { Spinner } from "@shared/spinner";
import { StatusTag, type StatusTone } from "@shared/status-tag";
import { useQuery } from "@tanstack/react-query";
import type { Order, OrderStatus } from "../model/types";

const STATUS: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  confirmed: { label: "Принят", tone: "ok" },
  cancelled: { label: "Отменён", tone: "danger" },
};

interface OrderDetailsDialogProps {
  orderId: string | null;
  onClose: () => void;
}

export const OrderDetailsDialog = ({ orderId, onClose }: OrderDetailsDialogProps) => {
  const open = orderId !== null;

  const { data, isPending, isError } = useQuery<Order>({
    queryKey: ["orders", "details", orderId],
    queryFn: async () => (await api.get<Order>(`/orders/${orderId}`)).data,
    enabled: open,
  });

  const { data: ingredients } = useIngredientsCatalog(open);
  const ingredientName = (id: string) => ingredients?.find((i) => i.id === id)?.name ?? "Ингредиент";

  const status = data ? STATUS[data.status] : undefined;
  const portions = data?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={`Заказ ${data ? data.externalOrderId ?? data.id.slice(0, 8) : ""}`}
      description={data ? formatDateTime(data.createdAt) : "Состав заказа"}
      aside={status && <StatusTag tone={status.tone}>{status.label}</StatusTag>}
    >
      {isPending ? (
        <div className="grid place-items-center p-6">
          <Spinner />
        </div>
      ) : isError ? (
        <Notice>Не удалось загрузить заказ</Notice>
      ) : (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2">
            <h3 className="flex justify-between text-sm text-muted">
              <span>Состав</span>
              <span className="tabular-nums">порций: {portions}</span>
            </h3>
            <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
              {data.items.map((item, index) => (
                <li key={`${item.dishId}-${index}`} className="flex justify-between gap-4 px-4 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate">{item.dishName}</span>
                    {item.excludedIngredients && item.excludedIngredients.length > 0 && (
                      <span className="block text-xs text-warn">
                        без: {item.excludedIngredients.map((e) => e.ingredientName.toLowerCase()).join(", ")}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums">× {item.quantity}</span>
                </li>
              ))}
            </ul>
          </section>

          {data.consumption.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm text-muted">Списано со склада</h3>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
                {data.consumption.map((c) => (
                  <li key={c.ingredientId} className="flex justify-between gap-4 px-4 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate">{ingredientName(c.ingredientId)}</span>
                      {c.allocations.length > 1 && (
                        <span className="block text-xs text-muted">из {c.allocations.length} партий</span>
                      )}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {c.quantity} {units[c.unit] ?? c.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Modal>
  );
};
