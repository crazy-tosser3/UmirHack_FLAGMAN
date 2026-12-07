import { ico } from "@lib/icon";
import type { TelegramAuthData } from "@lib/types";
import { apiErrorMessage } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { Field } from "@shared/field";
import { useRedirectTo } from "@shared/hooks/redirect-to";
import { Notice } from "@shared/notice";
import { PageTitle } from "@shared/page-title";
import { TelegramAuth } from "@widgets/telegram-auth";
import type { AxiosError } from "axios";
import { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { NavLink, useSearchParams } from "react-router-dom";
import LoginBtn from "./LoginBtn";

export function LoginPage() {
  const [err, setErr] = useState<AxiosError | null>(null);
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [tgError, setTgError] = useState<string | null>(null);

  const { login, loginTelegram } = useAuth();

  const redirectPath = searchParams.get("redirect") ?? "/";
  const redirectTo = useRedirectTo(redirectPath);

  const handleSubmit = async (event: React.SubmitEvent) => {
    event.preventDefault();

    try {
      await login(email, password);
      redirectTo();
    } catch (err) {
      setErr(err as AxiosError);
    }
  };

  const handleTelegram = async (data: TelegramAuthData) => {
    setTgError(null);
    try {
      await loginTelegram(data);
      redirectTo();
    } catch (err) {
      setTgError(apiErrorMessage(err, "Не удалось войти через Telegram"));
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageTitle title="Вход" />

      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-2xl font-medium">Вход</h1>
        <p className="text-sm text-muted">Войдите в аккаунт, чтобы продолжить работу</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Почта">
          <input
            required
            type="email"
            name="userEmail"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value.trim())}
            placeholder="name@company.com"
            className="input"
          />
        </Field>

        <Field label="Пароль">
          <div className="relative">
            <input
              required
              type={showPassword ? "text" : "password"}
              name="userPassword"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value.trim())}
              className="input pr-10"
            />
            <button
              type="button"
              aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              onClick={() => setShowPassword((prev) => !prev)}
              className="btn btn-ghost btn-icon btn-sm absolute right-0.5 top-0.5"
            >
              {showPassword ? <LuEyeOff {...ico} /> : <LuEye {...ico} />}
            </button>
          </div>
        </Field>

        <NavLink to="/password-reset" className="w-fit rounded text-sm text-muted transition-colors hover:text-fg">
          Не помню пароль
        </NavLink>

        <LoginBtn />

        {!!err && (
          <Notice>
            {err.status === 401 ? "Неверный логин или пароль" : "Произошла неизвестная ошибка, попробуйте войти позже"}
          </Notice>
        )}
      </form>

      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 text-xs text-faint">
          <span className="h-px flex-1 bg-line" />
          <span>для менеджеров и администраторов</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <TelegramAuth onAuth={handleTelegram} />
        {tgError && <Notice>{tgError}</Notice>}
      </div>

      <p className="text-sm text-muted">
        Нет аккаунта?{" "}
        <NavLink to="/register" className="rounded text-fg underline underline-offset-4 transition-colors hover:text-lav-ink">
          Зарегистрироваться
        </NavLink>
      </p>
    </div>
  );
}
