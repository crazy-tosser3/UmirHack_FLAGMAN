import { ico } from "@lib/icon";
import { apiErrorMessage } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { Field } from "@shared/field";
import { Notice } from "@shared/notice";
import type { AxiosError } from "axios";
import { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { useNavigate } from "react-router-dom";

export function SignupForm() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.SubmitEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signup({ name, restaurantName, email, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const status = (err as AxiosError).status;
      setError(
        status === 409
          ? "Аккаунт с такой почтой уже существует. Войдите или используйте другую почту."
          : apiErrorMessage(err, "Не удалось создать ресторан. Попробуйте позже."),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-2xl font-medium">Создать ресторан</h1>
        <p className="text-sm text-muted">
          Зарегистрируйте ресторан без приглашения и станьте его администратором. Сотрудников можно добавить сразу после.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Название ресторана">
          <input
            required
            maxLength={150}
            value={restaurantName}
            onChange={(event) => setRestaurantName(event.target.value)}
            placeholder="Например, «Пятница» на Садовой"
            className="input"
          />
        </Field>

        <Field label="Ваше имя">
          <input
            required
            maxLength={100}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Иван Иванов"
            className="input"
          />
        </Field>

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
              minLength={8}
              type={showPassword ? "text" : "password"}
              name="newPassword"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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

        <button type="submit" disabled={busy} className="btn btn-primary h-10">
          {busy ? "Создаём…" : "Создать ресторан"}
        </button>

        {error && <Notice>{error}</Notice>}
      </form>
    </div>
  );
}
