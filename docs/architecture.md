# Архитектура

## 1. Что делает приложение

Pantry — монолитное Spring Boot-приложение для учёта склада и меню ресторана.
Оно принимает заказы, списывает ингредиенты по партиям, ведёт стоп-лист,
считает аналитику, отдаёт SSE-события фронтенду и работает с Telegram-ботом.

Основные возможности:

- заказы с проверкой остатков и идемпотентностью;
- поставки партиями со сроком годности;
- автоматическое списание просрочки по таймеру;
- автоматический и ручной стоп-лист;
- горячие предложения (распродажа продуктов с истекающим сроком);
- аналитика: продажи, расход, списания, дефициты, прогноз, закупки;
- JWT-аутентификация, refresh-токены в Redis, приглашения, роли;
- вход через Telegram Login Widget и Telegram-бот;
- отдельные аккаунты поставщиков, API-ключи `pantry-<UUID4>` и заявки на поставку;
- SSE-поток обновлений для интерфейса;
- демо-данные и симулятор нагрузки.

## 2. Технологический стек

| Слой | Технологии |
|---|---|
| Язык / сборка | Java 25, Maven 3.10 (wrapper), Spring Boot 4.1.1 |
| Web | Spring MVC (`@RestController`, `HandlerInterceptor`), Bean Validation |
| Данные | Spring Data JPA, Hibernate, PostgreSQL 17, Flyway |
| Кэш / состояние | Redis 7 (refresh-токены, приглашения, версия склада) |
| Безопасность | JJWT 0.12, Argon2 (Spring Security Crypto) |
| Реальное время | `SseEmitter`, `@Async`-слушатели событий |
| Telegram | собственный минимальный клиент Bot API (long polling) |
| Тесты | JUnit 5, AssertJ, Testcontainers (PostgreSQL + Redis) |
| Прочее | Lombok, Jackson 3 (`tools.jackson`), React SPA в `client/` |

Приложение — один исполняемый jar. Фронтенд собирается в
`src/main/resources/static` и раздаётся тем же Spring-приложением.

## 3. Верхнеуровневая схема

```mermaid
flowchart LR
    subgraph Client["Браузер"]
        SPA["React SPA<br/>client/"]
    end

    subgraph Server["Spring Boot (src/main)"]
        Static["Раздача SPA<br/>SpaWebConfig"]
        API["REST API<br/>/api/v1/**"]
        Security["AuthInterceptor<br/>JWT + роли"]
        Services["Сервисы<br/>доменная логика"]
        Jobs["Планировщик<br/>ExpiryMonitor, EventSimulator, SSE heartbeat"]
        SSE["SseBroadcaster<br/>/api/v1/events"]
        Bot["Telegram-бот<br/>long polling"]
    end

    PG[("PostgreSQL<br/>Flyway")]
    Redis[("Redis")]
    TG["Telegram Bot API"]

    SPA -->|"HTML/JS/CSS"| Static
    SPA -->|"JSON + Bearer JWT"| Security --> API
    API --> Services --> PG
    Services --> Redis
    Jobs --> PG
    Services -->|"ApplicationEvent"| SSE
    Jobs -->|"ApplicationEvent"| SSE
    SSE -->|"text/event-stream"| SPA
    Bot <--> TG
    Bot --> Services
    SPA -.->|"Telegram Login Widget"| TG
```

## 4. Принципы упаковки кода

Код организован **по фичам**, а внутри фичи — **по слоям**:

```text
com.bitbyte.pantry.<feature>.controller  — HTTP-слой
com.bitbyte.pantry.<feature>.service     — бизнес-логика и транзакции
com.bitbyte.pantry.<feature>.repository  — Spring Data JPA
com.bitbyte.pantry.<feature>.entity      — JPA-сущности
com.bitbyte.pantry.<feature>.dto         — запросы и ответы API
com.bitbyte.pantry.<feature>.model       — enum'ы и value-объекты
com.bitbyte.pantry.<feature>.projection  — интерфейсы проекций JPQL
com.bitbyte.pantry.<feature>.config      — @ConfigurationProperties
```

Почему не «все контроллеры в одном пакете»: у проекта девять предметных
областей, и при плоской раскладке быстро теряется контекст. Фичевый пакет
позволяет держать контроллер, сервис, репозиторий и DTO одной области рядом,
а общие вещи — в `common` и `config`.

## 5. Сквозные (cross-cutting) пакеты

| Пакет | Назначение |
|---|---|
| `config` | `AsyncConfig`, `WebMvcConfig` (CORS + интерсептор), `SpaWebConfig`, `PasswordEncoderConfig`, `CorsProperties` |
| `common.api` | `ApiPaths` — базовый путь `/api/v1` |
| `common.dto` | `ErrorResponse`, `ValidationErrorDetail`, `PageResponse<T>` |
| `common.exception` | `ApiException`, `GlobalExceptionHandler` |
| `common.idempotency` | сущность, репозиторий и сервис `Idempotency-Key` |
| `common.transaction` | `Transactions` — единая точка `write`/`read` транзакций |
| `common.util` | `Paging`, `Hashes`, `Enums` |
| `common.projection` | `IdCount`, `IdSum` — проекции агрегатов |

## 6. Жизненный цикл HTTP-запроса

1. Запрос попадает в `DispatcherServlet`.
2. `WebMvcConfig` применяет `AuthInterceptor` ко всем `/api/v1/**`, кроме
   публичных путей (регистрация, вход, refresh, logout, приглашения, Telegram-вход).
3. `AuthInterceptor` читает `X-API-Key` или `Authorization: Bearer …`:
   - для JWT проверяет подпись (`JwtService.parse`);
   - для ключа `pantry-…` ищет SHA-256 в `supplier_api_keys`
     (`SupplierApiKeyService.authenticate`);
   - кладёт в атрибуты запроса `auth.userId` (`UUID`), `auth.role` (`Role`)
     и для API-ключа `auth.apiKeyId`.
4. Контроллер достаёт атрибуты через `@RequestAttribute`, для защищённых
   операций вызывает `Roles.require(role, Roles.STAFF/ADMIN)`.
5. Валидация тела — `@Valid` + аннотации Jakarta Validation; ошибки
   превращаются в `400 VALIDATION_ERROR` в `GlobalExceptionHandler`.
6. Сервис выполняет бизнес-логику и возвращает DTO. Контроллер оборачивает
   ответ в `ResponseEntity` и выставляет нужный HTTP-статус.
7. Ошибки домена бросают `ApiException(status, code, message, details)`;
   `GlobalExceptionHandler` отдаёт единый JSON `{"error": {...}}`.

Порядок и правила безопасности: публичные пути перечислены в
`WebMvcConfig.PUBLIC_PATHS`; всё остальное требует access-токен.

## 7. Транзакции

В проекте два подхода, и оба осознанны:

- **Декларативно** — `@Transactional` / `@Transactional(readOnly = true)` на
  сервисах (`CatalogService`, `AnalyticsService`, `AdminService`, `AuthService`,
  `OffersService` и т. д.). Это обычный путь для «прочитать/записать и вернуть DTO».
- **Программно** — `Transactions` (`common.transaction`), когда нужно явно
  очертить границы и выполнить действие после коммита. Так работают
  `DeliveryService`, `OrderService`, `StopListService`, `ExpiryMonitor`.

Важно: события `InventoryEvents.*` публикуются **после** завершения транзакции
(вне `tx.write(...)`), чтобы слушатели не увидели незакоммиченные данные.
Слушатели (`InventoryEventListener`) помечены `@Async` и обновляют SSE и
пересчёт стоп-листа.

`spring.jpa.open-in-view=false`: Lazy-связи нельзя читать в контроллере.
Все преобразования сущностей в DTO выполняются внутри транзакции сервиса.

## 8. Аутентификация и роли

- Access-токен — JWT (HS256), живёт `app.auth.access-ttl` (15 минут).
  В claim'ах: `sub` (id пользователя), `role` (admin/manager/employee), `jti`.
- Refresh-токен — случайные 32 байта, клиенту уходит в `HttpOnly` cookie
  `refresh_token` с путём `/api/v1/auth`. В Redis хранится хэш токена,
  семейство (`familyId`) и признак использования. При обновлении токен
  ротируется; повторное использование отзывает всё семейство.
- Приглашения — коды в Redis, хэш кода, роль, срок, число использований.
  Потребление атомарно (Lua-скрипт), поэтому одноразовая ссылка не может быть
  использована дважды.
- Пароли — Argon2 (`PasswordEncoderConfig`).
- Роли: `employee` — базовый доступ, `manager` + `admin` — staff,
  `admin` — управление пользователями и каталогом, `supplier` — внешний
  кабинет поставщика.
- Поставщик регистрируется по обычному приглашению (`role: supplier`) и сам
  выпускает API-ключи `pantry-<UUID4>` в `/supplier/api-keys`. В БД хранится
  только SHA-256 ключа; отозванный или чуждый ключ даёт `401 INVALID_API_KEY`.
- API-ключ принимается в `Authorization: Bearer` или `X-API-Key` и даёт роль
  `supplier`; управление ключами возможно только по JWT после входа по паролю.
- Telegram Login проверяется по HMAC-SHA256 (`TelegramDataValidator`),
  с ограничением возраста `auth_date`; вход доступен всем ролям.

### Идентификаторы и гибридный режим

```mermaid
flowchart LR
    REG["Система аккаунтов<br/>Account Registry"]
    ACC["Account ID<br/>сотрудник · гость · админ"]
    ORG["Org ID<br/>ресторан · поставщик"]
    INST["Инстанс<br/>DEPLOYMENT_MODE"]

    REG -- "выдаёт" --> ACC
    REG -- "выдаёт" --> ORG
    ORG -- "владеет" --> INST
    ACC -. "участник" .-> INST
```

- **Org ID** — арендатор: у `manager` это ресторан, у `supplier` — поставщик.
  Все данные ресторана и поставки фильтруются по этому идентификатору.
- **Account ID** — глобальный id участника: `employee`, `admin`, а также
  менеджер и поставщик как физические лица. Блокировка аккаунта закрывает вход,
  не затрагивая остальных участников организации.
- В SaaS-контуре ресторан — отдельная сущность `restaurants` с `org_id`;
  доступ пользователя задаёт `restaurant_memberships (restaurant_id, user_id,
  role, status)`. Роль в JWT — подсказка, `AuthInterceptor` перечитывает
  членство и берёт актуальную роль из БД.
- `@TenantId` на девяти таблицах каталога/склада/заказов автоматически
  подставляет и фильтрует `restaurant_id`; в локальном self-hosted режиме
  используется фиксированный tenant из V8.
- `users.id` — локальный PK, `users.account_id` — внешний Account ID
  (backfill из `id` в V7). JWT содержит `sub` (локальный id), `acc` и `org`;
  `AuthInterceptor` собирает `AuthContext` по локальной строке, поэтому
  переименование или смена роли не меняет идентичность.
- Инстанс (`deployment`) привязан к `restaurant_id` и `org_id`. Режим задаётся
  `DEPLOYMENT_MODE=self_hosted|cloud`; значение из окружения сверяется со
  строкой в БД, чтобы режим нельзя было подменить правкой БД.
- **Проверка доступа** (`AccessGuard`) выполняется на каждом защищённом
  запросе и при логине/refresh: активация инстанса → его приостановка →
  `restaurant_status` → локальный `users.status` → статусы реестра
  (`account_status`, `org_status`) при наличии проверенного снапшота.
  Блокировка реестра локально не снимается (`409 STATUS_MANAGED_BY_REGISTRY`).
- **Синхронизация**: инстанс тянет подписанный снапшот, проверяет подпись и
  цепочку (`prev_sha256`), затем проецирует статусы в `account_status` /
  `org_status`. Без связи живёт `offline-ttl` (24 ч), затем `offline-grace`
  (7 дней); после grace запросы получают `503 STATUS_SYNC_REQUIRED`.
  При `DEPLOYMENT_ACTIVATION_REQUIRED=false` (локальный режим) проверка
  статусов реестра отключена.

## 9. Складская модель (ключевая логика)

- Поставка создаёт `deliveries` + `stock_batches` + `stock_movements(RECEIPT)`.
- Партия хранит `received_quantity`, `remaining_quantity`, `expires_at`,
  флаги `expiring_notified`, `expired_processed`, `@Version`.
- Списание заказа идёт по **FEFO**: сначала партии с ближайшим сроком
  годности. В `StockBatchRepository.lockUsable` партии блокируются
  `PESSIMISTIC_WRITE` и сортируются `expires_at, id`, чтобы параллельные
  заказы не ловили deadlock.
- Движения склада (`stock_movements`) — неизменяемый журнал. `quantity`
  всегда положительное; направление задаёт `type`:
  `RECEIPT`, `ORDER_CONSUMPTION`, `EXPIRED_WRITE_OFF`, `ADJUSTMENT`.
- `ExpiryMonitor` раз в минуту:
  - списывает просроченные партии (`AUTO_WRITE_OFF=true` по умолчанию);
  - помечает партии, у которых срок истекает в ближайшие
    `expiry-warning-hours`;
  - публикует `batch.expired` / `batch.expiring` и `stock.updated`.
- Стоп-лист вычисляется динамически из остатков и просрочки
  (`StopListService.computeStates`), ручной стоп хранится в `dishes.manual_stop`.
- `ConsumptionStats` считает средний расход за 7 дней (но не меньше суток),
  чтобы прогнозы и закупки не завышались из-за часа пик.

Остатки и резервы: `reservedQuantity` в ответах пока всегда `0` — резервирование
не реализовано. При доработке это первое место, где нужно менять модель.

## 10. События и SSE

`InventoryEvents` — внутренние record-события Spring:

| Событие | Публикуется |
|---|---|
| `StockChanged` | после заказа, поставки, списания просрочки |
| `DeliveryCreated` | после создания поставки |
| `OrderConfirmed` | после успешного заказа |
| `ManualStopChanged` | после ручного стопа/снятия |
| `BatchExpiring` / `BatchExpired` | из `ExpiryMonitor` |

`InventoryEventListener` (`@Async`) превращает их в SSE-события
`stock.updated`, `delivery.created`, `order.confirmed`, `stop-list.updated`,
`offers.updated`, `batch.expiring`, `batch.expired` и отправляет через
`SseBroadcaster`. Подписчики хранятся в памяти инстанса; для нескольких
инстансов понадобится Redis Pub/Sub (об этом есть комментарий в коде).

## 11. Аналитика и прогнозирование

`AnalyticsService` — самый «математический» сервис:

- дневные отчёты считаются в часовом поясе `app.analytics.zone`;
- прогноз стоп-листа моделирует FEFO-расход и истечение партий на 30 дней;
- рекомендации закупки покрывают `coverDays` дней с учётом того, что часть
  партий истечёт до расхода;
- прогноз опирается на `ConsumptionStats.ratesPerSecond` — средний расход
  за последние 7 дней.

## 12. Telegram-бот

`TelegramBot` реализует `SmartLifecycle` и запускает отдельный daemon-поток
long polling, чтобы не блокировать общий планировщик. Команды обрабатывает
`BotCommands`: он ходит в те же сервисы, что и REST API, поэтому логика не
дублируется. Бот отвечает только менеджерам/админам с привязанным Telegram
(`users.telegram_id`). Вход через Telegram Login Widget доступен всем ролям.

## 13. Демо-режим

- `DemoDataSeeder` (`ApplicationRunner`) при пустой БД и `app.seed.enabled=true`
  создаёт ингредиенты, блюда и первую поставку.
- `EventSimulator` при `app.simulator.enabled=true` раз в `interval-ms`
  генерирует поставки и заказы через сервисы (не напрямую в БД).
- `AdminBootstrap` создаёт первого администратора из `app.admin.*`, если
  администраторов ещё нет.

## 14. Известные ограничения

- Резервирование остатков не реализовано (`reservedQuantity = 0`).
- SSE работает только в пределах одного инстанса.
- Нет OpenAPI/Swagger; контракт описан в `docs/api.md`, README и Postman-коллекции.
- Нет rate limiting и отдельного аудита действий пользователей.
- Каталог и склад не разделены на отдельные сервисы — это осознанный монолит.
- Гибридный режим реализован со стороны инстанса: схема `deployment`,
  `account_status`, `org_status`, `registry_snapshot`, guard и публичный
  `/deployment/status`. Сервис центрального реестра, `POST /deployment/activate`,
  проверка подписи снапшота и планировщик синхронизации пока не входят в этот
  репозиторий — статусы реестра начнут применяться, когда появится источник
  снапшотов.
- SaaS-контур живёт в том же приложении: рестораны, членства и изоляция данных
  по `restaurant_id` уже работают, но поставщик (`supply_plans`, API-ключи) и
  фоновые задачи (`ExpiryMonitor`, `EventSimulator`, `DemoDataSeeder`) пока
  привязаны к локальному tenant. Приглашения сотрудников в SaaS-режиме
  создаются администратором с паролем; email-рассылки нет.
