import { ico } from "@lib/icon";
import { cn, copyText } from "@lib/utils";
import { PageHeader } from "@shared/page-header";
import type { ReactNode } from "react";
import { LuCopy } from "react-icons/lu";
import { NavLink } from "react-router-dom";

const METHOD_STYLES = {
  GET: "bg-lav-soft text-lav-ink",
  POST: "bg-ok-soft text-ok",
  DELETE: "bg-danger-soft text-danger",
} as const;

const Code = ({ children }: { children: string }) => (
  <div className="relative overflow-hidden rounded-lg border border-line bg-sunken">
    <pre className="overflow-x-auto p-4 pr-12 font-mono text-xs leading-relaxed">{children}</pre>
    <button
      type="button"
      aria-label="Скопировать"
      onClick={() => copyText(children)}
      className="btn btn-ghost btn-icon btn-sm absolute right-1.5 top-1.5"
    >
      <LuCopy {...ico} />
    </button>
  </div>
);

const Endpoint = ({
  method,
  path,
  title,
  children,
}: {
  method: keyof typeof METHOD_STYLES;
  path: string;
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded px-1.5 py-0.5 font-mono text-[11px] font-medium", METHOD_STYLES[method])}>
          {method}
        </span>
        <code className="text-sm">{path}</code>
      </div>
      <p className="text-sm text-muted">{title}</p>
    </div>
    {children}
  </section>
);

const Params = ({ rows }: { rows: [name: string, type: string, text: string][] }) => (
  <dl className="flex flex-col divide-y divide-line rounded-lg border border-line text-sm">
    {rows.map(([name, type, text]) => (
      <div key={name} className="flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-baseline sm:gap-3">
        <dt className="min-w-40 shrink-0">
          <code className="text-[13px]">{name}</code>
          <span className="ml-2 text-xs text-faint">{type}</span>
        </dt>
        <dd className="text-muted">{text}</dd>
      </div>
    ))}
  </dl>
);

const BASE = `${window.location.origin}/api/v1`;
const KEY = "pantry-…";

export const SupplierDocsPage = () => (
  <>
    <PageHeader title="Документация API" meta="v1" />

    <div className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-2 rounded-xl border border-line bg-sunken p-5 text-sm">
        <p>
          Все запросы идут на <code className="text-[13px]">{BASE}</code> и требуют API-ключ из раздела{" "}
          <NavLink to="/dashboard/supplier/api-keys" className="underline underline-offset-4 hover:text-fg">
            API-ключи
          </NavLink>
          .
        </p>
        <p className="text-muted">
          Ключ действует, пока не отозван. Если сотрудник заблокирует аккаунт, ключ перестанет работать.
        </p>
      </div>

      <Endpoint method="GET" path="/supply/ingredients" title="Ингредиенты, которые можно заказать">
        <Params
          rows={[
            ["page", "int", "Страница с 1. По умолчанию 1"],
            ["limit", "int", "Записей на странице, 1–100. По умолчанию 20"],
            ["search", "string", "Поиск по названию"],
          ]}
        />
        <Code>{`curl "${BASE}/supply/ingredients?page=1&limit=20" \\
  -H "Authorization: Bearer ${KEY}"`}</Code>
        <p className="text-sm text-muted">
          Ответ: <code className="text-[13px]">{"{ items: [{ id, name, unit }], page, limit, total }"}</code>,
          где <code className="text-[13px]">unit</code> — <code className="text-[13px]">g</code>,{" "}
          <code className="text-[13px]">ml</code> или <code className="text-[13px]">pcs</code>.
        </p>
      </Endpoint>

      <Endpoint method="POST" path="/supply/plans" title="Заявка: что и когда вы привезёте">
        <Code>{`curl -X POST "${BASE}/supply/plans" \\
  -H "Authorization: Bearer ${KEY}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "plannedAt": "2026-12-10T09:00:00Z",
    "comment": "Плановая поставка",
    "items": [
      { "ingredientId": "becf4f4c-…", "quantity": 5000 }
    ]
  }'`}</Code>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
          <li>номер заявки присваивается автоматически в формате SP-ГГГГММДД-XXXX;</li>
          <li>
            <code className="text-[13px]">plannedAt</code> — ISO-время в будущем;
          </li>
          <li>каждый ингредиент указывается один раз;</li>
          <li>
            <code className="text-[13px]">quantity</code> больше нуля, до трёх знаков после запятой;
          </li>
          <li>
            <code className="text-[13px]">comment</code> необязателен, до 500 символов.
          </li>
        </ul>
        <p className="text-sm text-muted">
          Ответ <code className="text-[13px]">201</code> с созданной заявкой. Менеджер увидит её сразу.
        </p>
      </Endpoint>

      <Endpoint method="GET" path="/supply/plans" title="Свои заявки">
        <Params
          rows={[
            ["page", "int", "Страница с 1"],
            ["limit", "int", "Записей на странице, 1–100"],
            ["status", "string", "planned, fulfilled, rejected, cancelled"],
          ]}
        />
        <Code>{`curl "${BASE}/supply/plans?status=planned" \\
  -H "Authorization: Bearer ${KEY}"`}</Code>
        <p className="text-sm text-muted">
          Ответ:{" "}
          <code className="text-[13px]">{"{ items: [{ id, planNumber, plannedAt, status, itemsCount, … }], total }"}</code>.
          Заявки сортируются по дате поставки.
        </p>
      </Endpoint>

      <Endpoint method="GET" path="/supply/plans/{planId}" title="Одна заявка с составом">
        <Code>{`curl "${BASE}/supply/plans/{planId}" \\
  -H "Authorization: Bearer ${KEY}"`}</Code>
        <p className="text-sm text-muted">
          В ответе <code className="text-[13px]">items</code>:{" "}
          <code className="text-[13px]">{"[{ ingredientId, ingredientName, unit, quantity }]"}</code>. Чужие
          заявки недоступны — <code className="text-[13px]">404 SUPPLY_PLAN_NOT_FOUND</code>.
        </p>
      </Endpoint>

      <Endpoint method="DELETE" path="/supply/plans/{planId}" title="Отменить заявку">
        <Code>{`curl -X DELETE "${BASE}/supply/plans/{planId}" \\
  -H "Authorization: Bearer ${KEY}"`}</Code>
        <p className="text-sm text-muted">
          Заявка переходит в <code className="text-[13px]">cancelled</code>. Повторная отмена ничего не меняет
          и вернёт тот же ответ. Менеджер может отклонить заявку — тогда она получит статус{" "}
          <code className="text-[13px]">rejected</code>, а причина будет видна в заявке.
        </p>
      </Endpoint>

      <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-base font-medium">Ошибки</h2>
          <p className="text-sm text-muted">Все ответы с ошибкой имеют общий формат.</p>
        </div>
        <Code>{`{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Запрос содержит некорректные данные",
    "details": [],
    "requestId": "req-…"
  }
}`}</Code>
        <Params
          rows={[
            ["401 INVALID_API_KEY", "HTTP 401", "Ключ неверный, отозван или аккаунт заблокирован"],
            ["403 FORBIDDEN", "HTTP 403", "Ключ принадлежит не поставщику"],
            ["400 VALIDATION_ERROR", "HTTP 400", "Неверные поля, дата в прошлом, дубликат ингредиента"],
            ["404 INGREDIENT_NOT_FOUND", "HTTP 404", "Ингредиент не существует"],
            ["404 SUPPLY_PLAN_NOT_FOUND", "HTTP 404", "Заявка не найдена или принадлежит другому поставщику"],
          ]}
        />
      </section>

      <p className="text-sm text-muted">
        Управление ключами доступно только после входа в Pantry по паролю — по самому API-ключу новый ключ
        получить нельзя.
      </p>
    </div>
  </>
);
