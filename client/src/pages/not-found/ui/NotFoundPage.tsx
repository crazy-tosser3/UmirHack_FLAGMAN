import { PageTitle } from "@shared/page-title";
import { NavLink } from "react-router-dom";

export const NotFoundPage = () => (
  <div className="mx-auto flex min-h-[60dvh] max-w-sm flex-col items-center justify-center gap-3 text-center">
    <PageTitle title="404" />

    <p className="font-display text-5xl font-medium tabular-nums text-faint">404</p>
    <h1 className="font-display text-xl font-medium">Страница не найдена</h1>
    <p className="text-sm text-muted">Возможно, её больше не существует или адрес введён с ошибкой</p>
    <NavLink to="/" className="btn btn-secondary mt-2">
      На главную
    </NavLink>
  </div>
);
