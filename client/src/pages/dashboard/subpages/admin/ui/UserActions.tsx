import api from "@lib/api";
import { ico } from "@lib/icon";
import type { UserRole, UserStatus } from "@lib/types";
import { apiErrorMessage, cn, roleLabels, typedEntries } from "@lib/utils";
import { Modal } from "@shared/modal";
import { useToastStore } from "@shared/toasts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { LuLock, LuLockOpen, LuTrash2 } from "react-icons/lu";
import type { AdminUser } from "../model/types";

const useUserMutation = <T,>(user: AdminUser, path: "role" | "status", success: string) => {
  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  return useMutation({
    mutationFn: async (value: T) => {
      await api.patch(`/admin/users/${user.id}/${path}`, { [path]: value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      newToast(success, "success");
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось изменить пользователя"), "error"),
  });
};

export const RoleSelect = ({ user, disabled }: { user: AdminUser; disabled: boolean }) => {
  const mutation = useUserMutation<UserRole>(user, "role", "Роль изменена");

  return (
    <select
      aria-label="Роль"
      value={user.role}
      disabled={disabled || mutation.isPending}
      onChange={(e) => mutation.mutate(e.target.value as UserRole)}
      className="input h-8 w-auto cursor-pointer disabled:cursor-not-allowed"
    >
      {typedEntries(roleLabels).map(([role, label]) => (
        <option key={role} value={role}>{label}</option>
      ))}
    </select>
  );
};

export const StatusToggle = ({ user, disabled }: { user: AdminUser; disabled: boolean }) => {
  const blocked = user.status === "blocked";
  const title = blocked ? "Разблокировать" : "Заблокировать";
  const mutation = useUserMutation<Exclude<UserStatus, "pending">>(
    user,
    "status",
    blocked ? "Пользователь разблокирован" : "Пользователь заблокирован",
  );

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled || mutation.isPending}
      onClick={() => mutation.mutate(blocked ? "active" : "blocked")}
      className={cn("btn btn-ghost btn-icon btn-sm", blocked ? "hover:bg-ok-soft hover:text-ok" : "hover:bg-danger-soft hover:text-danger")}
    >
      {blocked ? <LuLockOpen {...ico} /> : <LuLock {...ico} />}
    </button>
  );
};

export const DeleteUser = ({ user, disabled }: { user: AdminUser; disabled: boolean }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const newToast = useToastStore((s) => s.newToast);

  const mutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/admin/user/${user.id}/delete`, { status: user.status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      newToast("Пользователь удалён", "success");
      setOpen(false);
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось удалить пользователя"), "error"),
  });

  return (
    <>
      <button
        type="button"
        title="Удалить"
        aria-label="Удалить"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className="btn btn-danger btn-icon btn-sm"
      >
        <LuTrash2 {...ico} />
      </button>

      <Modal
        open={open}
        onOpenChange={setOpen}
        size="sm"
        title="Удалить пользователя"
        description={`${user.name} · ${user.email}`}
      >
        <div className="flex flex-col gap-5">
          <p className="text-sm text-muted">
            Аккаунт и все его сессии будут удалены. Восстановить пользователя не получится.
          </p>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Отмена
            </button>
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
              className="btn bg-danger text-on-accent hover:opacity-90"
            >
              {mutation.isPending ? "Удаление" : "Удалить"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
