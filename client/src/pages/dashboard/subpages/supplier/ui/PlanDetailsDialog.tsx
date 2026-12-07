import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage, formatDateTime, units } from "@lib/utils";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { Spinner } from "@shared/spinner";
import { StatusTag } from "@shared/status-tag";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LuBan } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import { planStatus } from "../model/status";
import type { SupplyPlan } from "../model/types";

interface PlanDetailsDialogProps {
  planId: string | null;
  onClose: () => void;
  mode?: "own" | "staff";
}

export const PlanDetailsDialog = ({ planId, onClose, mode = "own" }: PlanDetailsDialogProps) => {
  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);
  const path = mode === "staff" ? "supply-plans" : "supply/plans";

  const { data, isPending, isError } = useQuery<SupplyPlan>({
    queryKey: ["supply-plan", planId],
    queryFn: async () => (await api.get<SupplyPlan>(`/${path}/${planId}`)).data,
    enabled: Boolean(planId),
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/supply/plans/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supply-plans"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plans-staff"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plan", planId] });
      newToast("Заявка отменена", "success");
      onClose();
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось отменить заявку"), "error"),
  });

  const state = data ? planStatus(data.status) : null;

  return (
    <Modal
      open={Boolean(planId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={data?.planNumber ? `Заявка ${data.planNumber}` : "Заявка на поставку"}
      description={data ? `Создана ${formatDateTime(data.createdAt)}` : "Состав и время поставки"}
    >
      {isPending ? (
        <div className="grid place-items-center p-10">
          <Spinner />
        </div>
      ) : isError || !data ? (
        <Notice>Не удалось загрузить заявку</Notice>
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="tabular-nums">{formatDateTime(data.plannedAt)}</span>
            {state && <StatusTag tone={state.tone}>{state.label}</StatusTag>}
          </div>

          {data.comment && <p className="text-sm text-muted">{data.comment}</p>}

          {data.rejectionReason && (
            <p className="rounded-lg border border-line bg-danger-soft px-4 py-3 text-sm text-danger">
              Причина отказа: {data.rejectionReason}
            </p>
          )}

          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line text-sm">
            {data.items.map((item) => (
              <li key={item.ingredientId} className="flex justify-between gap-4 px-4 py-2.5">
                <span className="truncate">{item.ingredientName}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  {item.quantity} {units[item.unit]}
                </span>
              </li>
            ))}
          </ul>

          {data.status === "planned" && mode === "own" && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(data.id)}
                className="btn btn-danger btn-sm"
              >
                <LuBan {...ico} />
                Отменить заявку
              </button>
            </div>
          )}

          {data.status === "planned" && mode === "staff" && (
            <div className="flex justify-end">
              <NavLink to={`/dashboard/deliveries/new?plan=${data.id}`} className="btn btn-primary btn-sm">
                Принять поставку
              </NavLink>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
