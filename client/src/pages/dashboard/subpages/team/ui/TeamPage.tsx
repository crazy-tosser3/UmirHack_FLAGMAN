import api from "@lib/api";
import { ico } from "@lib/icon";
import type { UserStatus } from "@lib/types";
import { apiErrorMessage, roleLabels, statusLabels } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { PageHeader } from "@shared/page-header";
import { Spinner } from "@shared/spinner";
import { Table } from "@shared/table";
import type { Cell, CellStatus, ColumnConfig } from "@shared/table";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuTrash2 } from "react-icons/lu";
import type { Member, MemberRole } from "../model/types";
import { InviteMemberDialog } from "./InviteMemberDialog";

const COLUMNS: ColumnConfig[] = [
  { label: "Имя", align: "left" },
  { label: "Почта", align: "left" },
  { label: "Роль", align: "left" },
  { label: "Статус", align: "left" },
  { label: "Добавлен", align: "right" },
  { label: "", align: "center" },
];

const ROLES: MemberRole[] = ["employee", "manager", "admin"];

const STATUS_TONE: Record<UserStatus, CellStatus> = {
  active: "high",
  pending: "medium",
  blocked: "low",
};

const CloudOnlyNotice = () => (
  <div className="p-5">
    <Notice tone="warn">
      Сотрудники доступны в облачном режиме: ресторан должен быть привязан к аккаунту.
    </Notice>
  </div>
);

export const TeamPage = () => {
  const { user } = useAuth();
  const restaurantId = user?.restaurantId ?? null;
  const newToast = useToastStore((s) => s.newToast);
  const queryClient = useQueryClient();
  const [removing, setRemoving] = useState<Member | null>(null);

  const { data, isPending, isError } = useQuery<Member[]>({
    queryKey: ["restaurant-members", restaurantId],
    enabled: Boolean(restaurantId),
    queryFn: async () => (await api.get<Member[]>(`/restaurants/${restaurantId}/members`)).data,
  });

  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: MemberRole }) => {
      await api.patch(`/restaurants/${restaurantId}/members/${userId}`, { role });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant-members", restaurantId] });
      newToast("Роль изменена", "success");
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось изменить роль"), "error"),
  });

  const removeMutation = useMutation({
    mutationFn: async (member: Member) => {
      await api.delete(`/restaurants/${restaurantId}/members/${member.userId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["restaurant-members", restaurantId] });
      newToast("Сотрудник удалён из ресторана", "success");
      setRemoving(null);
    },
    onError: (err) => {
      newToast(apiErrorMessage(err, "Не удалось удалить сотрудника"), "error");
      setRemoving(null);
    },
  });

  const rows: Cell[][] = (data ?? []).map((member) => {
    const isSelf = member.userId === user?.id;
    const disabled = member.membershipStatus === "disabled";

    return [
      { body: isSelf ? `${member.name} (вы)` : member.name, align: "left" },
      { body: member.email, align: "left" },
      {
        body: (
          <select
            aria-label={`Роль ${member.name}`}
            value={member.role}
            disabled={isSelf || disabled || roleMutation.isPending}
            onChange={(e) =>
              roleMutation.mutate({ userId: member.userId, role: e.target.value as MemberRole })
            }
            className="input h-8 w-auto cursor-pointer disabled:cursor-not-allowed"
          >
            {ROLES.map((value) => (
              <option key={value} value={value}>{roleLabels[value]}</option>
            ))}
          </select>
        ),
        align: "left",
      },
      disabled
        ? { body: "Отключён", status: "low" as CellStatus, align: "left" }
        : { body: statusLabels[member.status], status: STATUS_TONE[member.status], align: "left" },
      { body: new Date(member.createdAt).toLocaleDateString("ru-RU"), align: "right" },
      {
        body: (
          <button
            type="button"
            title="Убрать из ресторана"
            aria-label="Убрать из ресторана"
            disabled={isSelf || removeMutation.isPending}
            onClick={() => setRemoving(member)}
            className="btn btn-danger btn-icon btn-sm"
          >
            <LuTrash2 {...ico} />
          </button>
        ),
        align: "center",
      },
    ];
  });

  return (
    <>
      <PageHeader
        title="Сотрудники"
        meta={data?.length}
        actions={restaurantId ? <InviteMemberDialog restaurantId={restaurantId} /> : undefined}
      />

      {!restaurantId ? (
        <CloudOnlyNotice />
      ) : isPending ? (
        <div className="grid place-items-center p-16">
          <Spinner />
        </div>
      ) : isError ? (
        <div className="p-5">
          <Notice>Не удалось загрузить сотрудников</Notice>
        </div>
      ) : (
        <Table columns={COLUMNS} data={rows} />
      )}

      <Modal
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        size="sm"
        title="Убрать сотрудника"
        description={removing ? `${removing.name} · ${removing.email}` : ""}
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-muted">
            Аккаунт сохранится, но потеряет доступ к этому ресторану.
          </p>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setRemoving(null)}>
              Отмена
            </button>
            <button
              type="button"
              disabled={removeMutation.isPending}
              onClick={() => removing && removeMutation.mutate(removing)}
              className="btn bg-danger text-on-accent hover:opacity-90"
            >
              {removeMutation.isPending ? "Удаление" : "Убрать"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
