import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage } from "@lib/utils";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { Spinner } from "@shared/spinner";
import { StatusTag } from "@shared/status-tag";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig } from "@shared/table/model/types";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuEye, LuPlus, LuTrash2 } from "react-icons/lu";
import { NavLink } from "react-router-dom";
import { planStatus } from "../model/status";
import type { SupplyPlanSummary, SupplyPlansPage as PlansPage } from "../model/types";
import { PlanDetailsDialog } from "./PlanDetailsDialog";

const COLUMNS: ColumnConfig[] = [
  { label: "Номер", align: "left" },
  { label: "Поставка", align: "left" },
  { label: "Создана", align: "left" },
  { label: "Статус", align: "left" },
  { label: "Позиций", align: "right" },
  { label: "", align: "center" },
];

const LIMIT_OPTIONS = [20, 50, 100];

const formatMoment = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export const SupplierPlansPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState("");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<SupplyPlanSummary | null>(null);

  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  const { data, isPending, isError, isFetching } = useQuery<PlansPage>({
    queryKey: ["supply-plans", page, limit, status],
    queryFn: async () =>
      (await api.get<PlansPage>("/supply/plans", {
        params: { page, limit, status: status || undefined },
      })).data,
    placeholderData: (prev) => prev,
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/supply/plans/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supply-plans"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plans-staff"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plan", cancelling?.id] });
      newToast("Заявка отменена", "success");
      setCancelling(null);
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось отменить заявку"), "error"),
  });

  const transformPlan = (plan: SupplyPlanSummary): Cell[] => {
    const state = planStatus(plan.status);

    return [
      { body: plan.planNumber, align: "left" },
      { body: formatMoment(plan.plannedAt), align: "left" },
      { body: formatMoment(plan.createdAt), align: "left" },
      { body: <StatusTag tone={state.tone}>{state.label}</StatusTag>, align: "left" },
      { body: plan.itemsCount, align: "right" },
      {
        body: (
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              title="Состав заявки"
              aria-label="Состав заявки"
              onClick={() => setOpenedId(plan.id)}
              className="btn btn-ghost btn-icon btn-sm"
            >
              <LuEye {...ico} />
            </button>
            {plan.status === "planned" && (
              <button
                type="button"
                title="Отменить заявку"
                aria-label="Отменить заявку"
                onClick={() => setCancelling(plan)}
                className="btn btn-danger btn-icon btn-sm"
              >
                <LuTrash2 {...ico} />
              </button>
            )}
          </div>
        ),
        align: "center",
      },
    ];
  };

  const rows = (data?.items ?? []).map(transformPlan);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / limit)) : 1;
  const safePage = Math.min(page, totalPages);

  return (
    <>
      <PageHeader
        title="Мои заявки"
        meta={data ? data.total : undefined}
        actions={
          <NavLink to="/dashboard/supplier/plans/new" className="btn btn-primary btn-sm">
            <LuPlus {...ico} />
            Новая заявка
          </NavLink>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <select
          aria-label="Фильтр по статусу"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input w-auto cursor-pointer"
        >
          <option value="">Все статусы</option>
          <option value="planned">Запланированные</option>
          <option value="fulfilled">Выполненные</option>
          <option value="rejected">Отклонённые</option>
          <option value="cancelled">Отменённые</option>
        </select>

        <select
          aria-label="Записей на странице"
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
          className="input w-auto cursor-pointer"
        >
          {LIMIT_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n} на странице
            </option>
          ))}
        </select>
      </div>

      <div className="relative">
        {isPending && !data ? (
          <div className="grid place-items-center p-16">
            <Spinner />
          </div>
        ) : isError ? (
          <div className="p-5">
            <Notice>Не удалось загрузить заявки</Notice>
          </div>
        ) : (
          <Table columns={COLUMNS} data={rows} />
        )}

        {isFetching && data && (
          <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-surface/60">
            <Spinner />
          </div>
        )}
      </div>

      <Pager
        summary={data && data.total > 0 ? `Показано ${rows.length} из ${data.total}` : "Нет заявок"}
        page={safePage}
        totalPages={totalPages}
        busy={!data}
        onChange={setPage}
      />

      <PlanDetailsDialog planId={openedId} onClose={() => setOpenedId(null)} />

      <Modal
        open={Boolean(cancelling)}
        onOpenChange={(open) => {
          if (!open) setCancelling(null);
        }}
        size="sm"
        title="Отменить заявку"
        description={cancelling?.planNumber}
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-muted">
            Заявка получит статус «Отменена» и пропадёт из списка менеджера. Восстановить её нельзя, можно
            создать новую.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setCancelling(null)}>
              Не отменять
            </button>
            <button
              type="button"
              disabled={cancelMutation.isPending}
              onClick={() => cancelling && cancelMutation.mutate(cancelling.id)}
              className="btn bg-danger text-on-accent hover:opacity-90"
            >
              {cancelMutation.isPending ? "Отмена" : "Отменить заявку"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
