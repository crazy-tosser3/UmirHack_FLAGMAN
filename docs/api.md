# API

Базовый путь: `/api/v1` (`ApiPaths.V1`). Формат — JSON.
Авторизация — `Authorization: Bearer <accessToken>`.

В таблицах:

- **public** — без токена;
- **auth** — любой авторизованный пользователь;
- **staff** — `manager` или `admin`;
- **admin** — только `admin`;
- **supplier** — аккаунт поставщика (`/supplier/**`, `/supply/**`),
  доступ по JWT или API-ключу `pantry-<UUID4>`.

Постраничные ответы содержат `items`, `page`, `limit`, `total`
(общий базовый класс `PageResponse<T>`). Параметры: `page` с 1,
`limit` от 1 до 100 (по умолчанию 20).

Полные сценарии с диаграммами — в корневом `README.md`. Здесь — компактный
справочник, по которому удобно искать ручку и проверять контракт.

## 1. Аутентификация

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/auth/invite/verify` | public | Проверить код приглашения: `{code}` → роль, срок, остаток использований |
| POST | `/auth/register` | public | Регистрация по приглашению: `{name, email, password, code}` |
| POST | `/auth/signup` | public | Регистрация ресторана: `{name, email, password, restaurantName}` → создатель становится `admin` |
| POST | `/auth/login` | public | Вход: `{email, password}` → `{accessToken, tokenType, expiresIn, user, restaurants}` + refresh-cookie |
| POST | `/auth/switch` | auth | Переключить ресторан: `{restaurantId}` → новый access-токен и `user` с этим контекстом |
| POST | `/auth/telegram` | public | Вход по данным Telegram Login Widget (подпись проверяется) |
| POST | `/auth/refresh` | public | Новый access-токен по refresh-cookie; cookie ротируется |
| POST | `/auth/logout` | public | Отозвать refresh-токен и удалить cookie |
| GET | `/auth/me` | auth | Текущий пользователь |
| POST | `/auth/telegram/link` | auth | Привязать Telegram: данные виджета |
| DELETE | `/auth/telegram/link` | auth | Отвязать Telegram |

Особенности:

- refresh-токен передаётся только через `HttpOnly` cookie `refresh_token`
  с путём `/api/v1/auth`;
- access-токен живёт 15 минут (настраивается);
- при повторном использовании refresh-токена отзывается всё семейство
  (`REFRESH_TOKEN_REUSED`);
- регистрация по приглашению доступна в self-hosted контуре;
- в облачном контуре ресторан регистрируется через `/auth/signup`;
- `user.restaurantId` и `user.restaurants` описывают текущий и доступные
  рестораны; без `restaurantId` клиент работает в локальном self-hosted режиме;
- вход через Telegram доступен всем ролям с привязанным Telegram; команды
  бота с данными об остатках — только `manager`/`admin`.

Пример:

```bash
curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@gmail.com","password":"12345678"}'
```

## 2. Пользователи и приглашения (admin)

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/admin/users` | admin | Список; `search`, `role`, `status` |
| GET | `/admin/users/{userId}` | admin | Пользователь |
| PATCH | `/admin/users/{userId}` | admin | `{name?, email?}` |
| PATCH | `/admin/users/{userId}/role` | admin | `{role: admin \| manager \| employee \| supplier}` |
| PATCH | `/admin/users/{userId}/status` | admin | `{status: active \| blocked}` |
| POST | `/admin/users/invite` | admin | `{role, expiresAt?, clicks?}`; `clicks=0` — без лимита |
| DELETE | `/admin/users/invite/{code}` | admin | Отозвать приглашение |

Ограничения:

- приглашение живёт не дольше 30 дней;
- нельзя понизить/заблокировать последнего активного администратора
  (`409 LAST_ADMIN_REQUIRED`);
- блокировка отзывает все refresh-сессии пользователя.

## 3. Каталог

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/ingredients` | auth | Список; `search` |
| POST | `/ingredients` | admin | `{items: [{name, unit: g\|ml\|pcs}]}` |
| GET | `/dishes` | auth | Список блюд с составом; `search`, `active` |
| POST | `/dishes` | admin | `{items: [{name, isActive, ingredients: [{ingredientId, quantity}]}]}` |

Создание пачкой атомарно: если хотя бы один элемент невалиден, не сохраняется
ничего. Дубликаты имён проверяются без учёта регистра.

## 4. Поставки и склад (staff)

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/deliveries` | staff | Принять поставку; заголовок `Idempotency-Key` |
| GET | `/deliveries` | staff | Список; `search`, `from`, `to` |
| GET | `/deliveries/{deliveryId}` | staff | Поставка с партиями |
| GET | `/stock` | staff | Остатки; `ingredientId`, `search` |
| GET | `/stock/batches` | staff | Партии; `ingredientId`, `expiryStatus`, `expiresBefore` |

`expiryStatus`: `valid`, `expiring`, `expired`, `all`.

Тело поставки:

```json
{
  "deliveryNumber": "D-2026-001",
  "receivedAt": "2026-12-04T09:00:00Z",
  "items": [
    { "ingredientId": "…", "quantity": 3000, "expiresAt": "2026-12-10T09:00:00Z" }
  ]
}
```

Правила:

- `receivedAt` не более чем на 5 минут в будущем;
- просроченные партии не принимаются (`400 VALIDATION_ERROR`);
- поставка создаёт партии и движения `RECEIPT`;
- повтор с тем же `Idempotency-Key` и тем же телом вернёт ранее созданную
  поставку; другое тело → `409 IDEMPOTENCY_KEY_REUSED`.

## 5. Поставщики

Регистрация поставщика — по обычному приглашению администратора с
`role: supplier`. После входа поставщик сам выпускает API-ключ, участие
менеджера для этого не нужно.

API-ключ имеет вид `pantry-<UUID4>`. Открытое значение возвращается только в
ответе на создание, в БД хранится SHA-256. Передать ключ можно так:

- `Authorization: Bearer pantry-...`;
- `X-API-Key: pantry-...`.

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/supplier/api-keys` | supplier (JWT) | Активные ключи; секрет не возвращается |
| POST | `/supplier/api-keys` | supplier (JWT) | Создать ключ: `{name?}` → `{id, name, apiKey, createdAt}` |
| DELETE | `/supplier/api-keys/{keyId}` | supplier (JWT) | Отозвать ключ |
| GET | `/supply/ingredients` | supplier | Ингредиенты для заявки; `search` |
| POST | `/supply/plans` | supplier | Создать заявку «что и когда»; номер `SP-…` присваивается сервером |
| GET | `/supply/plans` | supplier | Свои заявки; `status` (`planned`, `fulfilled`, `cancelled`) |
| GET | `/supply/plans/{planId}` | supplier | Своя заявка |
| DELETE | `/supply/plans/{planId}` | supplier | Отменить заявку |
| GET | `/supply-plans` | staff | Все заявки; `status`, `supplierId`, `from`, `to`, `search` |
| GET | `/supply-plans/{planId}` | staff | Заявка любого поставщика |
| PATCH | `/supply-plans/{planId}/reject` | staff | Отклонить заявку: `{reason?}` → статус `rejected` |

Тело заявки:

```json
{
  "plannedAt": "2026-12-10T09:00:00Z",
  "comment": "Плановая поставка",
  "items": [
    { "ingredientId": "…", "quantity": 5000 }
  ]
}
```

Правила:

- номер заявки генерируется при создании: `SP-ГГГГММДД-XXXX`;
- `plannedAt` должен быть в будущем;
- ингредиент в заявке указывается один раз;
- отмена переводит заявку в `cancelled`, повторная отмена идемпотентна;
- принятие поставки с `supplyPlanId` переводит заявку в `fulfilled`; принятую
  заявку нельзя отменить;
- менеджер может отклонить заявку (`rejected`) с необязательной причиной;
- отменённую, отклонённую или принятую заявку нельзя изменить;
- ключ заблокированного поставщика перестаёт работать (`401 INVALID_API_KEY`);
- по API-ключу нельзя управлять ключами — только по JWT после входа по паролю.

## 6. Заказы

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| POST | `/orders` | auth | Создать заказ; `Idempotency-Key` |
| GET | `/orders` | staff | Список; `status`, `from`, `to`, `externalOrderId` |
| GET | `/orders/{orderId}` | auth | Заказ с позициями и списанием |
| GET | `/orders/{orderId}/consumption` | staff | Только списание по партиям |

```json
{
  "externalOrderId": "POS-42",
  "items": [
    { "dishId": "…", "quantity": 1 },
    { "dishId": "…", "quantity": 2, "excludedIngredientIds": ["…"] }
  ]
}
```

Правила:

- блюдо должно быть активно и не в ручном стопе;
- исключать можно только ингредиенты из рецепта (`400 INGREDIENT_NOT_IN_DISH`);
- потребность считается с учётом исключений;
- списание идёт по FEFO (ближайший срок годности);
- при нехватке заказ не создаётся, пишется дефицит, ответ
  `409 INSUFFICIENT_STOCK` с `details`;
- идемпотентность — как у поставок.

## 7. Меню (стоп-лист и предложения)

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/stop-list` | auth | Недоступные блюда; `reason` (`manual`, `insufficient_stock`, `expired_ingredient`) |
| PUT | `/stop-list/{dishId}` | staff | Ручной стоп (идемпотентно) |
| DELETE | `/stop-list/{dishId}` | staff | Снять ручной стоп |
| GET | `/offers` | auth | Горячие предложения; `limit`, `minPriority` |

Стоп-лист вычисляется из остатков и просрочки; ручной стоп хранится отдельно
и не отменяет нехватку продуктов.

## 8. Аналитика (staff)

| Метод | Путь | Параметры |
|---|---|---|
| GET | `/analytics/daily/dishes` | `date` (ISO, по умолчанию сегодня) |
| GET | `/analytics/daily/ingredients` | `date` |
| GET | `/analytics/write-offs` | `from`, `to`, `ingredientId` |
| GET | `/analytics/deficits` | `from`, `to`, `ingredientId` |
| GET | `/analytics/stock-forecast` | `ingredientId` |
| GET | `/analytics/supply-suggestions` | `coverDays` (1–30, по умолчанию 3) |

Даты считаются в часовом поясе `app.analytics.zone` (по умолчанию
`Europe/Moscow`). Период по умолчанию для отчётов — 30 дней.

## 9. События (SSE)

`GET /api/v1/events` — `text/event-stream`, требует Bearer-токен.
Каждые 25 секунд приходит комментарий `ping`.

| event | payload |
|---|---|
| `stock.updated` | `stockVersion`, `ingredientIds` |
| `stop-list.updated` | `updatedAt`, `affectedDishIds` |
| `offers.updated` | `generatedAt` |
| `order.confirmed` | `orderId`, `externalOrderId` |
| `delivery.created` | `deliveryId`, `deliveryNumber`, `ingredientIds` |
| `batch.expiring` | партия, ингредиент, количество, `expiresAt` |
| `batch.expired` | то же + `writtenOff` |

Подписчики хранятся в памяти инстанса. При горизонтальном масштабировании
нужен Redis Pub/Sub (см. комментарий в `SseBroadcaster`).

## 10. Развёртывание и статус доступа

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/deployment/status` | public | Режим, активация, статус инстанса и tenant, окна синхронизации |

`GET /deployment/status`:

```json
{
  "mode": "SELF_HOSTED",
  "activationState": "ACTIVE",
  "status": "ACTIVE",
  "activated": true,
  "activationRequired": false,
  "snapshotPresent": false,
  "instanceId": "…",
  "restaurantId": "…",
  "orgId": "…",
  "lastSyncAt": null,
  "graceUntil": null,
  "lastStatusVersion": 0,
  "offlineTtlSeconds": 86400,
  "graceSeconds": 604800,
  "supportUrl": "https://support.example.com"
}
```

Эндпоинт публичный: экран входа и экран блокировки должны показать причину,
не имея действующего токена.

Блокировка проверяется на каждом защищённом запросе (`AccessGuard`), а не
только при логине. Ответ с блокировкой — `403` (или `503` для проблем
инстанса) с объектом `details`:

```json
{
  "error": {
    "code": "ACCOUNT_DISABLED",
    "message": "ID Аккаунта отключен",
    "details": {
      "accountId": "…",
      "orgId": "…",
      "reasonCode": "payment",
      "blockedAt": "2026-01-01T00:00:00Z",
      "statusVersion": 12,
      "supportUrl": "https://support.example.com",
      "deploymentMode": "self_hosted",
      "checkedAt": "2026-01-01T00:00:10Z"
    },
    "requestId": "req-…"
  }
}
```

`reasonCode` — машинный код (`terms`, `payment`, `security`, `abuse`,
`owner_request`, `local_admin`), человекочитаемый текст остаётся в UI.
`statusVersion` монотонно растёт и помогает отличить устаревшее состояние.

## 11. Ошибки

Формат:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Недостаточно ингредиентов для создания заказа",
    "details": [],
    "requestId": "req-…"
  }
}
```

| HTTP | Код | Когда |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Неверные поля/параметры/формат |
| 400 | `INGREDIENT_NOT_IN_DISH` | Исключён ингредиент не из рецепта |
| 401 | `UNAUTHORIZED` | Нет/истёк access-токен |
| 401 | `INVALID_REFRESH_TOKEN` | Refresh-cookie недействительна |
| 401 | `REFRESH_TOKEN_REUSED` | Refresh-токен использован повторно |
| 401 | `INVALID_TELEGRAM_AUTH` | Неверная подпись Telegram |
| 401 | `INVALID_API_KEY` | API-ключ поставщика неверен или отозван |
| 401 | `TELEGRAM_AUTH_EXPIRED` | Устаревшие данные виджета |
| 403 | `FORBIDDEN` | Недостаточно прав |
| 403 | `RESTAURANT_ACCESS_DENIED` | Нет членства в запрошенном ресторане |
| 403 | `ACCOUNT_DISABLED` | Аккаунт заблокирован; `details` — `BlockDetails` |
| 403 | `ORG_DISABLED` | Заблокирована организация (`Org ID`) |
| 403 | `ACCOUNT_NOT_ACTIVATED` | Приглашение ещё не активировано (`PENDING_VERIFICATION`) |
| 403 | `INSTANCE_SUSPENDED`, `RESTAURANT_SUSPENDED` | Инстанс или ресторан приостановлен |
| 404 | `DISH_NOT_FOUND`, `ORDER_NOT_FOUND`, `DELIVERY_NOT_FOUND`, `USER_NOT_FOUND`, `INGREDIENT_NOT_FOUND` | Сущность не найдена |
| 404 | `RESTAURANT_NOT_FOUND` | Ресторан не найден |
| 404 | `INVITE_NOT_FOUND` | Приглашение недействительно, использовано или истекло |
| 404 | `API_KEY_NOT_FOUND`, `SUPPLY_PLAN_NOT_FOUND` | Ключ или заявка поставщика не найдены |
| 409 | `INSUFFICIENT_STOCK` | Не хватает продуктов; `details` — чего и сколько |
| 409 | `DISH_UNAVAILABLE` | Блюдо в стоп-листе/неактивно |
| 409 | `DISH_ALREADY_EXISTS`, `INGREDIENT_ALREADY_EXISTS` | Дубликат |
| 409 | `DELIVERY_ALREADY_EXISTS`, `ORDER_ALREADY_EXISTS` | Дубликат номера |
| 409 | `IDEMPOTENCY_KEY_REUSED` | Тот же ключ с другим телом |
| 409 | `LAST_ADMIN_REQUIRED` | Попытка убрать последнего админа |
| 409 | `MEMBER_ALREADY_EXISTS` | Пользователь уже состоит в ресторане |
| 409 | `EMAIL_ALREADY_EXISTS`, `TELEGRAM_ALREADY_LINKED` | Конфликт данных |
| 409 | `STATUS_MANAGED_BY_REGISTRY` | Локальная попытка снять блокировку реестра |
| 503 | `INSTANCE_NOT_ACTIVATED` | `DEPLOYMENT_ACTIVATION_REQUIRED=true`, инстанс не активирован |
| 503 | `STATUS_SYNC_REQUIRED` | Истёк offline TTL + grace, статус не подтверждён |
| 503 | `STATUS_UNVERIFIED` | В снапшоте нет статуса аккаунта/организации |
| 503 | `STOCK_LOCK_TIMEOUT` | Склад занят параллельной операцией |
| 503 | `TELEGRAM_DISABLED` | Telegram не настроен |

## 12. Идемпотентность

Заголовок `Idempotency-Key` (до 200 символов) поддерживают:

- `POST /deliveries` поддерживает необязательный `supplyPlanId`: поставка
  принимается по заявке поставщика и переводит её в `fulfilled`;
- `POST /orders`;
- `POST /deliveries`.

Ключ хранится в таблице `idempotency_keys` в той же транзакции, что и
операция. Повтор с тем же ключом и телом возвращает тот же ресурс; с другим
телом — `409 IDEMPOTENCY_KEY_REUSED`. Старые ключи чистит `ExpiryMonitor`
(старше 24 часов).

## 13. SaaS: рестораны и сотрудники

Ресторан — арендатор (`restaurant_id`), организация — владелец
(`org_id`). Пользователь связан с рестораном через членство с ролью.
Все данные каталога, склада и заказов автоматически фильтруются по
текущему `restaurant_id` (Hibernate `@TenantId`).

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/restaurants` | auth | Рестораны пользователя: `[{id, orgId, name, status, role}]` |
| POST | `/restaurants` | auth | Создать ресторан: `{name}`; создатель получает `admin` |
| GET | `/restaurants/{id}/members` | admin ресторана | Сотрудники: `userId`, `accountId`, `name`, `email`, `role`, `status`, `membershipStatus`, `createdAt` |
| POST | `/restaurants/{id}/members` | admin ресторана | Добавить напрямую: `{name, email, password?, role}`; `role` — `admin\|manager\|employee` |
| POST | `/restaurants/{id}/invites` | admin ресторана | Создать ссылку-приглашение: `{role, expiresAt?, clicks?}` → `{inviteUrl, expiresAt, clicks}` |
| DELETE | `/restaurants/{id}/invites/{code}` | admin ресторана | Отозвать приглашение |
| PATCH | `/restaurants/{id}/members/{userId}` | admin ресторана | Сменить роль: `{role}` |
| DELETE | `/restaurants/{id}/members/{userId}` | admin ресторана | Убрать из ресторана |

Особенности:

- ссылка-приглашение имеет вид `/register?code=…`; после регистрации по ней
  пользователь автоматически получает членство в этом ресторане с ролью из
  приглашения;
- существующий аккаунт может принять ресторанное приглашение, если верно указал
  свой пароль; глобальные self-hosted приглашения по-прежнему только для новых
  аккаунтов;
- `password` обязателен, если аккаунта с таким email ещё нет; существующий
  пользователь добавляется без смены пароля (при прямом `POST /members`);
- нельзя понизить или удалить последнего администратора ресторана
  (`409 LAST_ADMIN_REQUIRED`);
- чужой ресторан даёт `403 RESTAURANT_ACCESS_DENIED`;
- глобальные `/admin/**` в SaaS-контексте отдают `403`: управление идёт через
  `/restaurants/{id}/members`;
- смена ресторана перевыпускает access-токен с claim `rst`, refresh-сессия
  запоминает `restaurantId`;
- при `restaurant.status=suspended` защищённые запросы получают
  `403 RESTAURANT_SUSPENDED`.
