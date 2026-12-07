import api from "@lib/api";
import { ico } from "@lib/icon";
import { planStatus } from "@pages/dashboard/subpages/supplier";
import { PlanDetailsDialog } from "@pages/dashboard/subpages/supplier";
import type { SupplyPlanSummary, SupplyPlansPage as PlansPage } from "@pages/dashboard/subpages/supplier";
import { apiErrorMessage } from "@lib/utils";
import { Field } from "@shared/field";
import { useDebounce } from "@shared/hooks/use-debounce";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Pager } from "@shared/pager";
import { SearchInput } from "@shared/search-input";
import { Spinner } from "@shared/spinner";
import { StatusTag } from "@shared/status-tag";
import { Table } from "@shared/table";
import type { Cell, ColumnConfig } from "@shared/table/model/types";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuBan, LuEye } from "react-icons/lu";
import { NavLink } from "react-router-dom";

const COLUMNS: ColumnConfig[] = [
  { label: "Поставщик", align: "left" },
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

export const SupplyPlansStaffPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState("planned");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<SupplyPlanSummary | null>(null);
  const [reason, setReason] = useState("");

  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await api.patch(`/supply-plans/${id}/reject`, { reason: reason.trim() || undefined });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supply-plans-staff"] });
      queryClient.invalidateQueries({ queryKey: ["supply-plans"] });
      newToast("Заявка отклонена", "success");
      setRejecting(null);
      setReason("");
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось отклонить заявку"), "error"),
  });

  const search = useDebounce(searchInput, 300);

  const [prevFilters, setPrevFilters] = useState({ search, limit, status });
  if (prevFilters.search !== search || prevFilters.limit !== limit || prevFilters.status !== status) {
    setPrevFilters({ search, limit, status });
    if (page !== 1) setPage(1);
  }

  const { data, isPending, isError, isFetching } = useQuery<PlansPage>({
    queryKey: ["supply-plans-staff", page, limit, search, status],
    queryFn: async () =>
      (await api.get<PlansPage>("/supply-plans", {
        params: {
          page,
          limit,
          search: search || undefined,
          status: status || undefined,
        },
      })).data,
    placeholderData: (prev) => prev,
  });

  const transformPlan = (plan: SupplyPlanSummary): Cell[] => {
    const state = planStatus(plan.status);

    return [
      { body: plan.supplierName, align: "left" },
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
              <NavLink
                to={`/dashboard/deliveries/new?plan=${plan.id}`}
                className="btn btn-primary btn-sm whitespace-nowrap"
              >
                Принять
              </NavLink>
            )}
            {plan.status === "planned" && (
              <button
                type="button"
                title="Отклонить заявку"
                onClick={() => {
                  setReason("");
                  setRejecting(plan);
                }}
                className="btn btn-danger btn-sm whitespace-nowrap"
              >
                <LuBan {...ico} />
                Отклонить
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
      <PageHeader title="Заявки поставщиков" meta={data ? data.total : undefined} />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <SearchInput
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Поиск по поставщику или почте"
        />

        <select
          aria-label="Фильтр по статусу"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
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
          onChange={(e) => setLimit(Number(e.target.value))}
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

      <PlanDetailsDialog planId={openedId} onClose={() => setOpenedId(null)} mode="staff" />

      <Modal
        open={Boolean(rejecting)}
        onOpenChange={(open) => {
          if (!open) setRejecting(null);
        }}
        size="sm"
        title="Отклонить заявку"
        description={rejecting ? `${rejecting.planNumber} · ${rejecting.supplierName}` : undefined}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (rejecting) rejectMutation.mutate({ id: rejecting.id, reason });
          }}
          className="flex flex-col gap-5"
        >
          <Field label="Причина" hint="Необязательно. Поставщик увидит её в заявке">
            <input
              type="text"
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Например: не тот товар или истёк срок"
              className="input"
            />
          </Field>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setRejecting(null)}>
              Отмена
            </button>
            <button
              type="submit"
              disabled={rejectMutation.isPending}
              className="btn bg-danger text-on-accent hover:opacity-90"
            >
              {rejectMutation.isPending ? "Отклонение" : "Отклонить"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
