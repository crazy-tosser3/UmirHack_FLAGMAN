import api from "@lib/api";
import { ico } from "@lib/icon";
import { apiErrorMessage, copyText, formatDateTime, roleLabels } from "@lib/utils";
import { Field } from "@shared/field";
import { Modal } from "@shared/modal";
import { Notice } from "@shared/notice";
import { useToastStore } from "@shared/toasts";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { LuCopy, LuUserPlus } from "react-icons/lu";
import type { MemberInvite, MemberRole } from "../model/types";

const ROLES: MemberRole[] = ["employee", "manager", "admin"];

const TTL_OPTIONS = [
  { label: "1 день", hours: 24 },
  { label: "2 дня", hours: 48 },
  { label: "7 дней", hours: 24 * 7 },
  { label: "30 дней", hours: 24 * 30 - 1 },
];

const inviteCode = (url: string) => {
  try {
    return new URL(url).searchParams.get("code");
  } catch {
    return null;
  }
};

export const InviteMemberDialog = ({ restaurantId }: { restaurantId: string }) => {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<MemberRole>("employee");
  const [ttlHours, setTtlHours] = useState(48);
  const [clicks, setClicks] = useState("1");
  const [invite, setInvite] = useState<MemberInvite | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const newToast = useToastStore((s) => s.newToast);

  const resetForm = () => {
    setRole("employee");
    setTtlHours(48);
    setClicks("1");
    setInvite(null);
    setFormError(null);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: { role: MemberRole; expiresAt: string; clicks: number }) =>
      (await api.post<MemberInvite>(`/restaurants/${restaurantId}/invites`, payload)).data,
    onSuccess: (data) => {
      setInvite(data);
      setFormError(null);
    },
    onError: (err) => setFormError(apiErrorMessage(err, "Не удалось создать приглашение")),
  });

  const revokeMutation = useMutation({
    mutationFn: async (code: string) => {
      await api.delete(`/restaurants/${restaurantId}/invites/${code}`);
    },
    onSuccess: () => {
      newToast("Приглашение отозвано", "success");
      setInvite(null);
    },
    onError: (err) => setFormError(apiErrorMessage(err, "Не удалось отозвать приглашение")),
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) resetForm();
  };

  const handleSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    const count = Number(clicks);
    if (clicks.trim() === "" || !Number.isInteger(count) || count < 0 || count > 1000) {
      setFormError("Количество активаций должно быть от 0 до 1000");
      return;
    }

    createMutation.mutate({
      role,
      clicks: count,
      expiresAt: new Date(Date.now() + ttlHours * 3_600_000).toISOString(),
    });
  };

  const code = invite ? inviteCode(invite.inviteUrl) : null;

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm">
        <LuUserPlus {...ico} />
        Пригласить
      </button>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Приглашение в ресторан"
        description="Ссылка для регистрации сотрудника с заданной ролью"
      >
        {invite ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-sunken py-1.5 pl-3 pr-1.5">
              <span className="flex-1 truncate text-sm tabular-nums">{invite.inviteUrl}</span>
              <button
                type="button"
                aria-label="Скопировать ссылку"
                onClick={() => copyText(invite.inviteUrl)}
                className="btn btn-ghost btn-icon btn-sm"
              >
                <LuCopy {...ico} />
              </button>
            </div>

            <dl className="flex flex-col divide-y divide-line rounded-lg border border-line text-sm">
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Роль</dt>
                <dd>{roleLabels[role]}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Активаций</dt>
                <dd className="tabular-nums">{invite.clicks === 0 ? "Без ограничений" : invite.clicks}</dd>
              </div>
              <div className="flex justify-between gap-4 px-4 py-3">
                <dt className="text-muted">Действует до</dt>
                <dd className="tabular-nums">{formatDateTime(invite.expiresAt)}</dd>
              </div>
            </dl>

            {formError && <Notice>{formError}</Notice>}

            <div className="flex justify-end gap-2">
              {code && (
                <button
                  type="button"
                  disabled={revokeMutation.isPending}
                  onClick={() => revokeMutation.mutate(code)}
                  className="btn btn-secondary hover:text-danger"
                >
                  Отозвать
                </button>
              )}
              <button type="button" onClick={resetForm} className="btn btn-primary">
                Создать ещё
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Field label="Роль">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as MemberRole)}
                className="input cursor-pointer"
              >
                {ROLES.map((value) => (
                  <option key={value} value={value}>{roleLabels[value]}</option>
                ))}
              </select>
            </Field>

            <div className="flex flex-col gap-5 sm:flex-row">
              <Field label="Срок действия" className="flex-1">
                <select
                  value={ttlHours}
                  onChange={(e) => setTtlHours(Number(e.target.value))}
                  className="input cursor-pointer"
                >
                  {TTL_OPTIONS.map((option) => (
                    <option key={option.hours} value={option.hours}>{option.label}</option>
                  ))}
                </select>
              </Field>

              <Field label="Количество активаций" hint="0 — без ограничений" className="flex-1">
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={clicks}
                  onChange={(e) => setClicks(e.target.value)}
                  className="input tabular-nums"
                />
              </Field>
            </div>

            {formError && <Notice>{formError}</Notice>}

            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary" onClick={() => handleOpenChange(false)}>
                Отмена
              </button>
              <button type="submit" disabled={createMutation.isPending} className="btn btn-primary">
                {createMutation.isPending ? "Создание" : "Создать ссылку"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
};
