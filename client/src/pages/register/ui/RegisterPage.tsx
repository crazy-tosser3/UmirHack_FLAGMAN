import api from "@lib/api";
import { ico } from "@lib/icon";
import { Field } from "@shared/field";
import { Notice } from "@shared/notice";
import { PageTitle } from "@shared/page-title";
import type { AxiosError } from "axios";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { NavLink, useNavigate, useSearchParams } from "react-router-dom";

type RegisterData = {
  name: string;
  email: string;
  password: string;
  code: string;
};

const INITIAL_DATA: RegisterData = { name: "", email: "", password: "", code: "" };

const STEPS = [
  { id: "name", title: "Как к вам обращаться" },
  { id: "email", title: "Укажите почту" },
  { id: "password", title: "Придумайте пароль" },
  { id: "confirm", title: "Проверьте данные" },
] as const;

const slide = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.15, ease: [0.2, 0, 0, 1] as const },
};

export const RegisterPage = () => {
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [data, setData] = useState<RegisterData>({
    ...INITIAL_DATA,
    code: searchParams.get("code") ?? searchParams.get("invite") ?? "",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  const step = STEPS[stepIndex];
  const lastStep = stepIndex === STEPS.length - 1;

  const setField =
    (field: keyof RegisterData) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setData((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = (): string => {
    switch (step.id) {
      case "name":
        return data.name.trim().length >= 2 && data.name.trim().length <= 100 ? "" : "Введите имя (от 2 до 100 символов)";
      case "email":
        return /^\S+@\S+\.\S+$/.test(data.email) ? "" : "Почта записана неверно";
      case "password":
        return data.password.length >= 8 ? "" : "Пароль должен быть не короче 8 символов";
      default:
        return "";
    }
  };

  const next = async () => {
    const err = validate();
    if (err) return setError(err);
    setError("");

    if (!lastStep) {
      setStepIndex((i) => i + 1);
      return;
    }

    try {
      await api.post("/auth/register", data);
      setDone(true);
    } catch (err) {
      const error = err as AxiosError;

      setError(
        error.status === 404
          ? "Код недействителен. Обратитесь к администратору"
          : "Не удалось создать аккаунт. Возможно, почта занята или сервер временно недоступен",
      );
    }
  };

  const back = () => {
    setError("");
    setStepIndex((i) => Math.max(0, i - 1));
  };

  return (
    <div className="flex flex-col gap-8">
      <PageTitle title="Регистрация" />

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-medium">Регистрация</h1>
          <p className="text-sm tabular-nums text-muted">
            {done ? "Готово" : `Шаг ${stepIndex + 1} из ${STEPS.length}`}
          </p>
        </div>

        <div className="flex gap-1.5">
          {STEPS.map((s, index) => (
            <span
              key={s.id}
              className={`h-1 flex-1 rounded-full transition-colors ${done || index <= stepIndex ? "bg-accent" : "bg-sunken"}`}
            />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" {...slide} className="flex flex-col gap-4">
            <h2 className="font-display text-lg font-medium">Аккаунт создан</h2>
            <p className="text-sm text-muted">Теперь можно войти с вашей почтой и паролем</p>
            <button type="button" className="btn btn-primary h-10" onClick={() => navigate("/login")}>
              Войти
            </button>
          </motion.div>
        ) : (
          <motion.div key={step.id} {...slide} className="flex flex-col gap-5">
            <h2 className="font-display text-lg font-medium">{step.title}</h2>

            <form
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              {step.id === "name" && (
                <input
                  autoFocus
                  aria-label="Имя"
                  autoComplete="name"
                  className="input"
                  placeholder="Иван Иванов"
                  value={data.name}
                  onChange={setField("name")}
                />
              )}

              {step.id === "email" && (
                <input
                  autoFocus
                  type="email"
                  aria-label="Почта"
                  autoComplete="email"
                  className="input"
                  placeholder="name@company.com"
                  value={data.email}
                  onChange={setField("email")}
                />
              )}

              {step.id === "password" && (
                <div className="relative">
                  <input
                    autoFocus
                    required
                    aria-label="Пароль"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    name="userPassword"
                    value={data.password}
                    onChange={setField("password")}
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
              )}

              {step.id === "confirm" && (
                <div className="flex flex-col gap-4">
                  <dl className="flex flex-col divide-y divide-line rounded-lg border border-line text-sm">
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">Имя</dt>
                      <dd className="truncate">{data.name}</dd>
                    </div>
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">Почта</dt>
                      <dd className="truncate">{data.email}</dd>
                    </div>
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-muted">Пароль</dt>
                      <dd className="tabular-nums">{data.password.length} символов</dd>
                    </div>
                  </dl>

                  <Field label="Код-приглашение">
                    <input
                      required
                      className="input"
                      placeholder="XXXXXX-XXXX-XXX-..."
                      value={data.code}
                      onChange={setField("code")}
                    />
                  </Field>
                </div>
              )}

              {error && <Notice>{error}</Notice>}

              <div className="flex gap-2">
                {stepIndex > 0 && (
                  <button type="button" className="btn btn-secondary h-10" onClick={back}>
                    Назад
                  </button>
                )}
                <button type="submit" className="btn btn-primary h-10 flex-1">
                  {lastStep ? "Подтвердить" : "Далее"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-sm text-muted">
        Уже есть аккаунт?{" "}
        <NavLink to="/login" className="rounded text-fg underline underline-offset-4 transition-colors hover:text-lav-ink">
          Войти
        </NavLink>
      </p>
    </div>
  );
};
