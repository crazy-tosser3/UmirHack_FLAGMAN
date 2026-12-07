import { ico } from "@lib/icon";
import type { TelegramAuthData, UserRole } from "@lib/types";
import { canUseTelegram, cn } from "@lib/utils";
import { Spinner } from "@shared/spinner";
import { useEffect, useState } from "react";
import { LuSend } from "react-icons/lu";

const BOT_ID = Number(import.meta.env.VITE_TELEGRAM_BOT_ID);
const WIDGET_SRC = "https://telegram.org/js/telegram-widget.js?22";

interface TelegramLogin {
  auth: (
    options: { bot_id: number; request_access?: "write" },
    callback: (data: TelegramAuthData | false) => void,
  ) => void;
}

declare global {
  interface Window {
    Telegram?: { Login?: TelegramLogin };
  }
}

let widgetLoading: Promise<TelegramLogin> | null = null;

const loadWidget = () => {
  if (window.Telegram?.Login) return Promise.resolve(window.Telegram.Login);

  widgetLoading ??= new Promise<TelegramLogin>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () =>
      window.Telegram?.Login ? resolve(window.Telegram.Login) : reject(new Error("Telegram widget"));
    script.onerror = () => {
      script.remove();
      widgetLoading = null;
      reject(new Error("Telegram widget"));
    };
    document.head.appendChild(script);
  });

  return widgetLoading;
};

interface TelegramAuthProps {
  onAuth: (data: TelegramAuthData) => Promise<void> | void;
  role?: UserRole;
  label?: string;
  className?: string;
}

export const TelegramAuth = ({
  onAuth,
  role,
  label = "Войти через Telegram",
  className,
}: TelegramAuthProps) => {
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const allowed = Boolean(BOT_ID) && (!role || canUseTelegram(role));

  useEffect(() => {
    if (allowed) loadWidget().catch(() => undefined);
  }, [allowed]);

  if (role && !canUseTelegram(role)) return null;

  if (!BOT_ID) {
    return (
      <p className={cn("flex items-center gap-2 text-sm text-muted", className)}>
        <LuSend {...ico} className="shrink-0" />
        Вход через Telegram не настроен
      </p>
    );
  }

  const handleClick = () => {
    const login = window.Telegram?.Login;
    if (!login) {
      setStatus("Telegram ещё загружается, попробуйте через пару секунд");
      loadWidget().catch(() => setStatus("Не удалось загрузить Telegram, проверьте соединение"));
      return;
    }

    setPending(true);
    setStatus("Подтвердите вход в окне Telegram");

    login.auth({ bot_id: BOT_ID, request_access: "write" }, async (data) => {
      if (!data) {
        setPending(false);
        setStatus("Вход отменён");
        return;
      }

      setStatus(null);
      try {
        await onAuth(data);
      } finally {
        setPending(false);
      }
    });
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <button type="button" disabled={pending} onClick={handleClick} className="btn btn-secondary h-10 w-full">
        {pending ? <Spinner size={16} /> : <LuSend {...ico} />}
        {label}
      </button>
      {status && <p className="text-sm text-muted">{status}</p>}
    </div>
  );
};
