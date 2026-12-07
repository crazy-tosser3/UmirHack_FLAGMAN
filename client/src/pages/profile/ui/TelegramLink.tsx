import api from "@lib/api";
import { ico } from "@lib/icon";
import type { TelegramAuthData, User } from "@lib/types";
import { apiErrorMessage, canUseTelegram } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { StatusTag } from "@shared/status-tag";
import { useToastStore } from "@shared/toasts";
import { useMutation } from "@tanstack/react-query";
import { TelegramAuth } from "@widgets/telegram-auth";
import { LuUnlink } from "react-icons/lu";

export const TelegramLink = ({ user }: { user: User }) => {
  const { updateUser } = useAuth();
  const newToast = useToastStore((s) => s.newToast);

  const unlink = useMutation({
    mutationFn: async () => (await api.delete<User>("/auth/telegram/link")).data,
    onSuccess: (next) => {
      updateUser(next);
      newToast("Telegram отвязан", "success");
    },
    onError: (err) => newToast(apiErrorMessage(err, "Не удалось отвязать Telegram"), "error"),
  });

  const handleLink = async (data: TelegramAuthData) => {
    try {
      const res = await api.post<User>("/auth/telegram/link", data);
      updateUser(res.data);
      newToast("Telegram привязан", "success");
    } catch (err) {
      newToast(apiErrorMessage(err, "Не удалось привязать Telegram"), "error");
    }
  };

  if (!canUseTelegram(user.role)) return null;

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <h2 className="border-b border-line px-6 py-4 font-display text-base font-medium">Telegram</h2>

      <div className="px-6 py-4">
        {user.telegramLinked ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <StatusTag tone="ok" className="text-sm text-fg">
              {user.telegramUsername ? `@${user.telegramUsername}` : "Привязан, без username"}
            </StatusTag>
            <button
              type="button"
              disabled={unlink.isPending}
              onClick={() => unlink.mutate()}
              className="btn btn-danger btn-sm ml-auto"
            >
              <LuUnlink {...ico} />
              Отвязать
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted">
              Привяжите Telegram, чтобы входить в один клик и получать уведомления от бота
            </p>
            <TelegramAuth role={user.role} onAuth={handleLink} label="Привязать Telegram" className="items-start" />
          </div>
        )}
      </div>
    </section>
  );
};
