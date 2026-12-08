# Модель данных

Схема создаётся и обновляется Flyway-миграциями в
`src/main/resources/db/migration`. Hibernate работает в режиме
`ddl-auto=validate`: приложение не меняет схему само, а падает при
несоответствии сущностей и БД.

## 1. Миграции

| Версия | Файл | Что делает |
|---|---|---|
| V1 | `V1__init_schema.sql` | Все основные таблицы, индексы, CHECK-ограничения |
| V2 | `V2__order_item_excluded_ingredients.sql` | Исключённые ингредиенты в позиции заказа |
| V3 | `V3__sync_legacy_users.sql` | Синхронизация старых `users`: nullable `password_hash`, `telegram_id`, уникальность |
| V4 | `V4__suppliers.sql` | Роль `SUPPLIER`, API-ключи и заявки поставщиков |
| V5 | `V5__supply_plan_number.sql` | Номер заявки поставщика `SP-…` |
| V6 | `V6__supply_plan_rejection.sql` | Отклонение заявки поставщика |
| V7 | `V7__hybrid_accounts_and_deployment.sql` | `account_id` / `org_id`, источник статуса, `deployment`, `account_status`, `org_status`, `registry_snapshot` |

Правила:

- нельзя менять уже применённые миграции — Flyway проверяет checksum;
- новая миграция — только новым файлом `V5__...sql`, `V6__...sql` и т. д.;
- DDL и данные в одной миграции допустимы, но лучше разделять;
- локально схему можно пересоздать через `docker compose down -v`.

## 2. Таблицы и сущности

| Таблица | Entity | Назначение |
|---|---|---|
| `users` | `auth/entity/UserEntity` | Пользователи, роли, Telegram, статус, `account_id` / `org_id` |
| `deployment` | `deployment/entity/DeploymentEntity` | Одна строка: режим (`SELF_HOSTED` / `CLOUD`), активация, tenant |
| `account_status` | `auth/entity/AccountStatusEntity` | Статус `Account ID`, подтверждённый реестром |
| `org_status` | `auth/entity/OrgStatusEntity` | Статус `Org ID` (организация/поставщик), подтверждённый реестром |
| `registry_snapshot` | `deployment/entity/RegistrySnapshotEntity` | Подписанный снапшот реестра и время синхронизации |
| `ingredients` | `catalog/entity/IngredientEntity` | Справочник ингредиентов |
| `dishes` | `catalog/entity/DishEntity` | Блюда, ручной стоп, `stopped_since` |
| `dish_ingredients` | `catalog/entity/DishIngredientEntity` | Рецепт: количество на порцию |
| `deliveries` | `inventory/entity/DeliveryEntity` | Поставки |
| `stock_batches` | `inventory/entity/StockBatchEntity` | Партии со сроком годности |
| `stock_movements` | `inventory/entity/StockMovementEntity` | Журнал движений склада |
| `stock_deficits` | `orders/entity/StockDeficitEntity` | Отказы из-за нехватки продуктов |
| `orders` | `orders/entity/CustomerOrderEntity` | Заказы |
| `order_items` | `orders/entity/OrderItemEntity` | Позиции заказа |
| `order_item_excluded_ingredients` | `OrderItemEntity.excludedIngredientIds` | Ингредиенты, убранные гостем |
| `idempotency_keys` | `common/idempotency/IdempotencyKeyEntity` | Ключи идемпотентности |
| `supplier_api_keys` | `supply/entity/SupplierApiKeyEntity` | API-ключи поставщиков (хранится хэш) |
| `supply_plans` | `supply/entity/SupplyPlanEntity` | Заявки поставщиков «что и когда» |
| `supply_plan_items` | `supply/entity/SupplyPlanItemEntity` | Позиции заявки |

## 3. Ключевые поля

### users

```text
id uuid PK
email varchar(255) UNIQUE NOT NULL
name varchar(100) NOT NULL
password_hash varchar(255) NULL      -- NULL у пользователей без пароля (Telegram)
role varchar(32) NOT NULL            -- ADMIN | MANAGER | EMPLOYEE | SUPPLIER
status varchar(32) NOT NULL          -- ACTIVE | PENDING_VERIFICATION | DISABLED
account_id uuid NOT NULL             -- Account ID: стабильный id участника в системе аккаунтов
org_id uuid NULL                     -- Org ID: организация; задан у MANAGER и SUPPLIER
status_source varchar(16) NOT NULL   -- LOCAL | REGISTRY; кто управляет статусом
status_version bigint NOT NULL       -- версия статуса из реестра, для диагностики
blocked_reason varchar(64) NULL
blocked_at timestamptz NULL
telegram_id bigint UNIQUE NULL
telegram_username varchar(64) NULL
created_at / updated_at timestamptz
```

Инварианты:

- email нормализуется в lowercase на уровне сервиса;
- `PENDING_VERIFICATION` — пользователь приглашён, но ещё не активирован;
- `DISABLED` — блокировка, refresh-сессии отзываются;
- `telegram_id` уникален: один Telegram — один аккаунт;
- `SUPPLIER` — отдельный аккаунт поставщика, доступ к `/supplier/**` и
  `/supply/**` по JWT или API-ключу;
- `account_id` заполняется миграцией как `id` для существующих строк и
  никогда не меняется при смене email/роли;
- `org_id` обязателен для `MANAGER` и `SUPPLIER`: это граница арендатора
  (ресторан или поставщик). Остальные роли живут на уровне `account_id`;
- `status_source = LOCAL` — блокировку поставил локальный админ;
  `REGISTRY` — решение центральной системы аккаунтов, локально не снимается.

### deployment / account_status / org_status / registry_snapshot

```text
deployment (ровно одна строка, id boolean PK):
  instance_id uuid UNIQUE
  restaurant_id uuid NULL           -- ресторан этого инстанса
  org_id uuid NULL                  -- организация ресторана
  mode varchar(16)                  -- SELF_HOSTED | CLOUD (из DEPLOYMENT_MODE)
  activation_state varchar(24)      -- UNACTIVATED | ACTIVE | SUSPENDED
  registry_url varchar(255) NULL
  instance_token_enc text NULL      -- токен инстанса после активации
  last_sync_at timestamptz NULL     -- последняя успешная синхронизация
  last_status_version bigint
  grace_until timestamptz NULL      -- конец grace period
  restaurant_status varchar(16)     -- ACTIVE | SUSPENDED
  instance_status varchar(24)       -- ACTIVE | SUSPENDED | REVOKED

account_status:
  account_id uuid PK
  org_id uuid NULL
  status varchar(16)                -- ACTIVE | BLOCKED
  status_version bigint
  reason_code varchar(64) NULL
  blocked_at timestamptz NULL

org_status:
  org_id uuid PK
  status / status_version / reason_code / blocked_at -- аналогично

registry_snapshot:
  id bigint PK
  jws text                          -- подписанный снапшот реестра
  sha256 / prev_sha256              -- цепочка версий
  issued_at / fetched_at / verified_at
```

Как это связано:

- **Account ID** — глобальный идентификатор участника (`users.account_id`).
  На него ссылаются `account_status`, локальный `users` и будущие сессии.
- **Org ID** — арендатор. У `MANAGER` это ресторан, у `SUPPLIER` — поставщик.
  Org задаёт границы данных: менеджер видит свой ресторан, поставщик — свои
  заявки; сотрудник наследует Org от менеджера, но проверяется по Account ID.
- **Инстанс** (`deployment`) привязан к ресторану (`restaurant_id`) и его
  организации (`org_id`). Self-hosted и cloud используют одну модель: разница
  только в `mode` и источнике статуса.
- `account_status` / `org_status` — проекция проверенного снапшота. Если
  снапшота нет, `AccessGuard` доверяет локальному `users.status`; если есть —
  реестр главнее, локально такую блокировку снять нельзя
  (`409 STATUS_MANAGED_BY_REGISTRY`).

### supplier_api_keys

```text
id uuid PK
user_id uuid FK -> users ON DELETE CASCADE
name varchar(100) NOT NULL
key_hash varchar(64) UNIQUE NOT NULL -- SHA-256 от pantry-<UUID4>
created_at timestamptz NOT NULL
last_used_at timestamptz NULL
revoked_at timestamptz NULL
```

Открытый ключ хранится только в ответе на создание. Отзыв — установка
`revoked_at`, запись остаётся для аудита.

### supply_plans / supply_plan_items

```text
supply_plans:
  id uuid PK
  supplier_id uuid FK -> users ON DELETE CASCADE
  planned_at timestamptz NOT NULL
  status varchar(32) NOT NULL          -- PLANNED | CANCELLED
  comment varchar(500) NULL
  created_at / updated_at timestamptz

supply_plan_items:
  id uuid PK
  plan_id uuid FK -> supply_plans ON DELETE CASCADE
  ingredient_id uuid FK -> ingredients
  quantity numeric(14,3) NOT NULL CHECK (quantity > 0)
  UNIQUE (plan_id, ingredient_id)
```

Заявка описывает, что поставщик планирует привезти и когда. Фактическая
приёмка по-прежнему оформляется через `POST /deliveries`.

### ingredients

```text
id uuid PK
name varchar(100) UNIQUE NOT NULL
unit varchar(8) NOT NULL             -- g | ml | pcs
created_at timestamptz NOT NULL
```

### dishes / dish_ingredients

```text
dishes:
  id uuid PK
  name varchar(100) UNIQUE NOT NULL
  active boolean NOT NULL
  manual_stop boolean NOT NULL
  stopped_since timestamptz NULL

dish_ingredients:
  id uuid PK
  dish_id uuid FK -> dishes
  ingredient_id uuid FK -> ingredients
  quantity numeric(14,3) NOT NULL
  UNIQUE (dish_id, ingredient_id)
```

`stopped_since` — когда блюдо стало недоступно по остаткам/сроку
(не ручной стоп). Используется в ответах стоп-листа.

### deliveries / stock_batches

```text
deliveries:
  id uuid PK
  delivery_number varchar(100) UNIQUE NOT NULL
  received_at timestamptz NOT NULL
  created_at timestamptz NOT NULL
  status varchar(32) NOT NULL         -- ACCEPTED

stock_batches:
  id uuid PK
  delivery_id uuid FK
  ingredient_id uuid FK
  received_quantity numeric(14,3) NOT NULL
  remaining_quantity numeric(14,3) NOT NULL
  expires_at timestamptz NOT NULL
  expiring_notified boolean NOT NULL
  expired_processed boolean NOT NULL
  version bigint NOT NULL             -- @Version
  created_at timestamptz NOT NULL
  INDEX (ingredient_id, expires_at)
```

Инварианты:

- `received_quantity >= remaining_quantity >= 0`;
- FEFO: списание идёт по возрастанию `expires_at`, при равенстве — по `id`;
- `expired_processed` защищает от повторного списания одной партии;
- `expiring_notified` защищает от повторного уведомления о скором сроке;
- `version` — оптимистическая блокировка, поле обновляется Hibernate.

### stock_movements

```text
id uuid PK
batch_id uuid FK -> stock_batches NOT NULL
ingredient_id uuid FK -> ingredients NOT NULL
order_id uuid FK -> orders NULL
type varchar(32) NOT NULL            -- RECEIPT | ORDER_CONSUMPTION | EXPIRED_WRITE_OFF | ADJUSTMENT
quantity numeric(14,3) NOT NULL      -- всегда положительное
created_at timestamptz NOT NULL
INDEX (type, created_at)
```

Журнал неизменяемый. Направление задаёт `type`, а не знак количества.
`ADJUSTMENT` зарезервирован под ручные корректировки (пока не используется).

### orders / order_items

```text
orders:
  id uuid PK
  external_order_id varchar(100) UNIQUE NULL
  status varchar(32) NOT NULL        -- CONFIRMED | CANCELLED
  created_at timestamptz NOT NULL

order_items:
  id uuid PK
  order_id uuid FK
  dish_id uuid FK
  quantity integer NOT NULL

order_item_excluded_ingredients:
  order_item_id uuid FK ON DELETE CASCADE
  ingredient_id uuid FK
  PK (order_item_id, ingredient_id)
```

Одно и то же блюдо с разными наборами исключений — разные позиции заказа.
Позиция хранит только `dish_id` и количество; рецепт читается из
`dish_ingredients` на момент заказа.

### stock_deficits

```text
id uuid PK
ingredient_id uuid FK
required_quantity numeric(14,3) NOT NULL
available_quantity numeric(14,3) NOT NULL
external_order_id varchar(100) NULL
created_at timestamptz NOT NULL
```

Пишется при отказе в заказе, чтобы аналитика могла показать, чего и сколько
не хватало. Отказ коммитится, хотя заказ не создаётся — это осознанно.

### idempotency_keys

```text
id varchar(300) PK                   -- scope:key, например delivery:abc
request_hash varchar(64) NOT NULL    -- SHA-256 тела
resource_id uuid NOT NULL
created_at timestamptz NOT NULL
```

Запись создаётся в той же транзакции, что и операция: ключ появляется только
при успехе. `ExpiryMonitor` удаляет записи старше 24 часов.

## 4. Связи

```mermaid
erDiagram
    ingredients ||--o{ dish_ingredients : "входит в"
    dishes ||--o{ dish_ingredients : "рецепт"
    deliveries ||--o{ stock_batches : "партии"
    ingredients ||--o{ stock_batches : "остатки"
    stock_batches ||--o{ stock_movements : "движения"
    orders ||--o{ order_items : "позиции"
    dishes ||--o{ order_items : ""
    order_items ||--o{ order_item_excluded_ingredients : "без"
    orders |o--o{ stock_movements : "списание"
    ingredients ||--o{ stock_deficits : ""
    users ||--o{ supplier_api_keys : "ключи"
    users ||--o{ supply_plans : "заявки"
    supply_plans ||--o{ supply_plan_items : "позиции"
    ingredients ||--o{ supply_plan_items : ""
    users ||--o| account_status : "Account ID"
    users }o--o| org_status : "Org ID"
    deployment ||--o| registry_snapshot : "статус"
    deployment }o--o| org_status : "tenant"
```

## 5. Что важно помнить при доработке

1. **Не отдавайте Entity наружу.** `spring.jpa.open-in-view=false`, поэтому
   Lazy-связи в контроллере приведут к `LazyInitializationException`.
2. **Деньги/количества** — только `BigDecimal` (`numeric(14,3)`), не `double`.
3. **Время** — `Instant` в БД и API; день считается в `app.analytics.zone`.
4. **UUID** генерирует Hibernate (`GenerationType.UUID`), а не БД.
5. **Удаление** сущностей не используется: заказы и движения — история.
6. **Новые CHECK-ограничения** добавляйте в миграции и отражайте в enum.
7. **Индексы** под новые запросы добавляйте отдельной миграцией; уже
   существующие: `(ingredient_id, expires_at)` и `(type, created_at)`.
8. **Account ID vs Org ID.** Права и блокировки проверяйте по тому
   идентификатору, к которому привязана роль: `MANAGER`/`SUPPLIER` — по
   `org_id`, остальные — по `account_id`. `users.id` — только локальный PK,
   в токенах и API используйте `account_id`.
