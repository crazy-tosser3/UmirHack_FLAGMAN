# Что изменилось при рефакторинге

Рефакторинг не менял поведение API и схему БД. Все 75 тестов проходят
(`./mvnw test`). Ниже — карта изменений, чтобы вы могли быстро найти
знакомый класс по старому имени.

## 1. Координаты и пакеты

| Было | Стало |
|---|---|
| `groupId: com.example` | `groupId: com.bitbyte` |
| `artifactId: UmirHack_Flagman` | `artifactId: pantry` |
| jar `UmirHack_Flagman-*.jar` | jar `pantry-*.jar` |
| `com.example.UmirHack_Flagman` | `com.bitbyte.pantry` |
| `UmirHackFlagmanApplication` | `PantryApplication` |
| `spring.application.name=UmirHack_Flagman` | `spring.application.name=pantry` |

> История имени пакета: `com.example.UmirHack_Flagman` → `com.flagman.pantry` → текущее `com.bitbyte.pantry` (groupId `com.bitbyte`). В таблицах ниже «стало» уже с текущим именем.

Пакеты фич остались, но внутри появились слои:

```text
com.example.UmirHack_Flagman.catalog.CatalogService
    → com.bitbyte.pantry.catalog.service.CatalogService

com.example.UmirHack_Flagman.orders.OrderHandler
    → com.bitbyte.pantry.orders.controller.OrderController
```

## 2. Переименование классов

| Было | Стало |
|---|---|
| `AuthHandler` / `UserHandler` | `AuthController` |
| `AdminHandler` | `AdminController` |
| `CatalogHandler` | `CatalogController` |
| `InventoryHandler` | `InventoryController` |
| `OrderHandler` | `OrderController` |
| `MenuHandler` | `MenuController` |
| `AnalyticsHandler` | `AnalyticsController` |
| `EventsHandler` | `EventsController` |
| `UserRepoDB` | `UserRepository` |
| `DishRepoDB` | `DishRepository` |
| `IngredientRepoDB` | `IngredientRepository` |
| `DeliveryRepoDB` | `DeliveryRepository` |
| `StockBatchRepoDB` | `StockBatchRepository` |
| `StockMovementRepoDB` | `StockMovementRepository` |
| `CustomerOrderRepoDB` | `CustomerOrderRepository` |
| `OrderItemRepoDB` | `OrderItemRepository` |
| `StockDeficitRepoDB` | `StockDeficitRepository` |
| `IdempotencyKeyRepoDB` | `IdempotencyKeyRepository` |
| `WebConfig` | `WebMvcConfig` |
| `SpaConfig` | `SpaWebConfig` |
| `Argon2Conf` | `PasswordEncoderConfig` |
| `AppConfig` | `AsyncConfig` |

## 3. DTO

| Было | Стало |
|---|---|
| `LoginData` | `LoginRequest` |
| `RegisterData` | `RegisterRequest` |
| `UpdateUserData` | `UpdateUserRequest` |
| `CreateInvite` | `CreateInviteRequest` |
| `ChangeRole` | `ChangeRoleRequest` |
| `ChangeStatus` | `ChangeStatusRequest` |
| `InviteToken` | `InviteTokenRequest` |
| `UserList` | `UserPageResponse` |
| `CreateDish` | `CreateDishesRequest` |
| `PostIngredientsList` | `CreateIngredientsRequest` |
| `IngredientList` | `IngredientPageResponse` |
| `DishList` | `DishPageResponse` |
| `DeliveryData` | `CreateDeliveryRequest` |
| `AllDeliveryResponse` | `DeliveryPageResponse` |
| `StockResponse` | `StockPageResponse` |
| `StockBatchesResponse` | `StockBatchPageResponse` |
| `CreateOrderData` | `CreateOrderRequest` |
| `OrderData` | `OrderResponse` |
| `OrderList` | `OrderPageResponse` |
| `ConsuptionData` (опечатка) | `ConsumptionResponse` |
| `TelegramAuthDto` | `TelegramAuthRequest` |
| `auth/dto/Role`, `auth/dto/UserStatus` | `auth/model/Role`, `auth/model/UserStatus` |
| `inventory/dto/BatchStatus` | `inventory/model/BatchStatus` |

JSON-контракт не менялся: имена полей остались прежними.

## 4. Структурные изменения

- Каждая фича получила подпакеты `controller`, `service`, `repository`,
  `entity`, `dto`, при необходимости `config`, `model`, `projection`.
- `common` разделён на `api`, `dto`, `exception`, `idempotency`, `projection`,
  `transaction`, `util`.
- Конфигурация вынесена в `config` (`AsyncConfig`, `WebMvcConfig`,
  `SpaWebConfig`, `PasswordEncoderConfig`, `CorsProperties`).
- Появился базовый `PageResponse<T>`; 9 DTO списков наследуют его.
- Появился `UserMapper` — один формат пользователя для `AuthService` и
  `AdminService` (раньше `toResponse` дублировался).
- Появился `Transactions` — единая точка `write`/`read` транзакций.
- Появился `Enums.parseOrNull` — единый разбор enum из query-параметров.
- `Role` теперь типизирован: интерсептор кладёт в атрибут `Role`, а не
  `String`; `Roles.require` принимает `Set<Role>`.
- `@ConfigurationPropertiesScan` на главном классе: отдельные
  `@EnableConfigurationProperties` больше не нужны.
- `InviteService.create` принимает `Instant` и сам генерирует код;
  возвращает `Invite(code, url, expiresAt, clicks)`.
- `IdempotencyService` больше не зависит от `Paging`.
- `RefreshTokenService` переиспользует `Hashes.sha256`.
- Удалён дублирующий каталог `wrapper/` (остался `.mvn/wrapper`).
- `rundb.txt` заменён на `compose.yaml`.
- Добавлены `.editorconfig`, `docs/`, unit-тесты на утилиты.

## 5. Конфигурация и безопасность

| Изменение | Причина |
|---|---|
| `spring.jpa.open-in-view=false` | Lazy-связи не должны утекать в контроллер |
| `app.cors.allowed-origins` + `CORS_ALLOWED_ORIGINS` | CORS больше не захардкожен |
| `app.telegram.bot-token` по умолчанию пустой | в `application.properties` был реальный токен — его нельзя хранить в репозитории |
| `app.telegram.bot-username` по умолчанию пустой | то же |
| `compose.yaml` | единая инфраструктура PostgreSQL + Redis |
| `application.properties` сгруппирован по разделам | проще читать и искать |

Если у вас в `.env` был `TELEGRAM_BOT_TOKEN`, ничего не сломается: значение
подхватится из окружения. Если токена не было — бот просто выключен.

## 6. Что осталось прежним

- Все URL и HTTP-статусы.
- Формат JSON запросов и ответов (кроме имён Java-классов).
- Схема БД и миграции V1–V3.
- Переменные окружения (кроме добавленной `CORS_ALLOWED_ORIGINS`).
- Логика FEFO, стоп-листа, идемпотентности, прогнозов.
- Поведение SSE и Telegram-бота.
- Фронтенд в `client/` не менялся.

## 7. Как проверялось

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
./mvnw -DskipTests test-compile
./mvnw test
```

Результат: `Tests run: 75, Failures: 0, Errors: 0` — интеграционные тесты
на Testcontainers (PostgreSQL 17 + Redis 7) и unit-тесты утилит.

## 8. Если IDE не видит проект

1. Импортируйте `pom.xml` заново (Maven-проект).
2. Убедитесь, что Project SDK = 25.
3. Удалите старые run-конфигурации: главный класс теперь
   `com.bitbyte.pantry.PantryApplication`.
4. Пересоберите: `./mvnw clean test-compile`.

## 9. Куда двигаться дальше

Идеи, которые логично добавить следующими (не являются частью рефакторинга):

1. **OpenAPI/Swagger** (`springdoc-openapi`) — контракт в коде, а не только в docs.
2. **Разделение unit/integration тестов** через `@Tag("integration")` и
   Maven-профиль, чтобы `mvn test` без Docker проходил быстро.
3. **Резервирование остатков** — сейчас `reservedQuantity = 0`.
4. **Redis Pub/Sub для SSE** — если появится больше одного инстанса.
5. **MapStruct** — если мапперов станет больше; пока хватает статических
   `*Mapper` и приватных методов.
6. **Rate limiting** на `/auth/login` и `/auth/telegram`.
7. **Аудит действий** (кто принял поставку, кто сменил роль).
8. **CI** (GitHub Actions): `test-compile` + unit-тесты + интеграционные
   тесты с Docker.
9. **Валидация `.env` при старте** и fail-fast для обязательных секретов.
