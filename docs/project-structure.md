# Структура проекта

## 1. Координаты проекта

| Что | Значение |
|---|---|
| Maven groupId | `com.bitbyte` |
| Maven artifactId | `pantry` |
| Базовый пакет | `com.bitbyte.pantry` |
| Главный класс | `com.bitbyte.pantry.PantryApplication` |
| Java | 25 |
| Spring Boot | 4.1.1 |

Прежний пакет `com.example.UmirHack_Flagman` и имена `*Handler` / `*RepoDB`
убраны: они не соответствовали Java-соглашениям и путали слой с ролью класса.

## 2. Дерево каталогов

```text
.
├── client/                          React + Vite фронтенд
├── docs/                            документация для разработчика
├── postman/                         коллекции запросов
├── scripts/                         Python-симулятор нагрузки
├── src/main/java/com/bitbyte/pantry/
│   ├── PantryApplication.java       точка входа + @ConfigurationPropertiesScan
│   ├── config/                      общая конфигурация Spring
│   │   ├── AsyncConfig.java         @EnableAsync + @EnableScheduling
│   │   ├── WebMvcConfig.java        JWT-интерсептор + CORS
│   │   ├── SpaWebConfig.java        раздача собранного SPA
│   │   ├── PasswordEncoderConfig.java  Argon2
│   │   └── CorsProperties.java      app.cors.allowed-origins
│   ├── common/                      переиспользуемые технические вещи
│   │   ├── api/ApiPaths.java        /api/v1
│   │   ├── dto/                     ErrorResponse, ValidationErrorDetail, PageResponse
│   │   ├── exception/               ApiException + GlobalExceptionHandler
│   │   ├── idempotency/             Idempotency-Key: entity/repository/service
│   │   ├── projection/              IdCount, IdSum
│   │   ├── transaction/Transactions.java
│   │   └── util/                    Paging, Hashes, Enums
│   ├── auth/                        вход, JWT, refresh, приглашения, пользователи
│   │   ├── bootstrap/AdminBootstrap.java
│   │   ├── config/                  AuthProperties, InviteProperties, AdminProperties
│   │   ├── controller/              AuthController, AdminController
│   │   ├── dto/                     LoginRequest, UserResponse, UserPageResponse, ...
│   │   ├── entity/UserEntity.java
│   │   ├── mapper/UserMapper.java
│   │   ├── model/                   Role, UserStatus
│   │   ├── repository/UserRepository.java
│   │   ├── security/                AuthInterceptor, Roles
│   │   └── service/                 AuthService, AdminService, InviteService, JwtService, RefreshTokenService
│   ├── catalog/                     ингредиенты и блюда
│   │   ├── controller/CatalogController.java
│   │   ├── dto/                     CreateIngredientsRequest, DishPageResponse, ...
│   │   ├── entity/                  IngredientEntity, DishEntity, DishIngredientEntity
│   │   ├── repository/              IngredientRepository, DishRepository
│   │   └── service/CatalogService.java
│   ├── inventory/                   поставки, партии, склад, сроки годности
│   │   ├── config/InventoryProperties.java
│   │   ├── controller/InventoryController.java
│   │   ├── dto/                     CreateDeliveryRequest, StockPageResponse, ...
│   │   ├── entity/                  DeliveryEntity, StockBatchEntity, StockMovementEntity
│   │   ├── model/                   MovementType, DeliveryStatus, BatchStatus
│   │   ├── projection/              IngredientStockRow, IngredientDayRow, WriteOffRow
│   │   ├── repository/              DeliveryRepository, StockBatchRepository, StockMovementRepository
│   │   ├── service/                 DeliveryService, StockService, StockVersionService, ExpiryMonitor
│   │   └── stats/ConsumptionStats.java
│   ├── supply/                      поставщики: API-ключи и заявки на поставку
│   │   ├── controller/              SupplierApiKeyController, SupplyController, SupplyPlanAdminController
│   │   ├── dto/                     SupplierApiKeyResponse, CreateSupplyPlanRequest, SupplyPlanResponse, ...
│   │   ├── entity/                  SupplierApiKeyEntity, SupplyPlanEntity, SupplyPlanItemEntity
│   │   ├── model/SupplyPlanStatus.java
│   │   ├── repository/              SupplierApiKeyRepository, SupplyPlanRepository, SupplyPlanItemRepository
│   │   └── service/                 SupplierApiKeyService, SupplyPlanService
│   ├── orders/                      заказы, списание, дефициты
│   │   ├── controller/OrderController.java
│   │   ├── dto/                     CreateOrderRequest, OrderResponse, ...
│   │   ├── entity/                  CustomerOrderEntity, OrderItemEntity, StockDeficitEntity
│   │   ├── model/OrderStatus.java
│   │   ├── projection/              DeficitRow, DishDayRow
│   │   ├── repository/              CustomerOrderRepository, OrderItemRepository, StockDeficitRepository
│   │   └── service/OrderService.java
│   ├── menu/                        стоп-лист и горячие предложения
│   │   ├── controller/MenuController.java
│   │   ├── dto/                     StopListResponse, OffersResponse, ManualStopResponse
│   │   ├── model/StopReasonCode.java
│   │   └── service/                 StopListService, OffersService
│   ├── analytics/                   отчёты, прогноз, закупки
│   │   ├── config/AnalyticsProperties.java
│   │   ├── controller/AnalyticsController.java
│   │   ├── dto/                     DailyDishesResponse, StockForecastResponse, ...
│   │   └── service/AnalyticsService.java
│   ├── events/                      внутренние события и SSE
│   │   ├── controller/EventsController.java
│   │   ├── dto/                     SSE-payload'ы
│   │   ├── event/InventoryEvents.java
│   │   ├── listener/InventoryEventListener.java
│   │   └── service/SseBroadcaster.java
│   ├── telegram/                    бот и Telegram Login
│   │   ├── bot/                     TelegramBot, BotCommands
│   │   ├── client/TelegramBotClient.java
│   │   ├── config/TelegramProperties.java
│   │   ├── dto/TelegramAuthRequest.java
│   │   ├── service/TelegramAuthVerifier.java
│   │   └── util/TelegramDataValidator.java
│   └── demo/                        демо-данные и симулятор
│       ├── config/                  SeedProperties, SimulatorProperties
│       ├── seed/DemoDataSeeder.java
│       └── simulation/EventSimulator.java
├── src/main/resources/
│   ├── application.properties
│   └── db/migration/                Flyway: V1, V2, V3
├── src/test/java/com/bitbyte/pantry/
│   ├── *IntegrationTest.java        интеграционные тесты через HTTP + Testcontainers
│   ├── support/IntegrationTest.java базовый класс: HTTP-клиент, фикстуры, очистка БД
│   ├── support/TestcontainersConfig.java
│   ├── common/util/*Test.java       быстрые unit-тесты
│   └── telegram/TelegramDataValidatorTest.java
├── compose.yaml                     PostgreSQL + Redis для разработки
├── Dockerfile
├── pom.xml
└── README.md
```

## 3. Правила именования

| Слой | Суффикс / имя | Пример |
|---|---|---|
| HTTP | `*Controller` | `CatalogController` |
| Бизнес-логика | `*Service` | `OrderService` |
| Spring Data JPA | `*Repository` | `DishRepository` |
| JPA-сущность | `*Entity` | `StockBatchEntity` |
| Входящий DTO | `*Request` | `CreateOrderRequest`, `LoginRequest` |
| Исходящий DTO | `*Response` | `OrderResponse`, `StockPageResponse` |
| Постраничный ответ | `*PageResponse extends PageResponse<T>` | `OrderPageResponse` |
| Настройки | `*Properties` | `InventoryProperties` |
| Enum / value object | без суффикса, в `model` | `MovementType`, `OrderStatus` |
| Проекция JPQL | `*Row` | `IngredientStockRow` |
| Маппер | `*Mapper` | `UserMapper` |
| Планировщик / слушатель | по смыслу | `ExpiryMonitor`, `InventoryEventListener` |

Запрещённые имена, оставшиеся от старой версии: `*Handler`, `*RepoDB`,
`*Data` для request-DTO. Если добавляете новый класс — используйте таблицу выше.

## 4. Правила слоёв

### Controller

- Только HTTP: разбор параметров, `@Valid`, выбор статуса, `ResponseEntity`.
- Не содержит бизнес-логики, не ходит в репозитории, не открывает транзакции.
- Проверка роли — `Roles.require(role, Roles.STAFF/ADMIN)`.
- Для защищённых ручек получает `@RequestAttribute(AuthInterceptor.USER_ID_ATTR) UUID userId`
  и/или `@RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role`.

### Service

- Вся бизнес-логика и границы транзакций.
- Возвращает DTO, а не сущности (кроме внутренних методов).
- Бросает `ApiException` с HTTP-статусом, кодом и сообщением.
- Публикует доменные события через `ApplicationEventPublisher` после записи.
- Для чтения — `@Transactional(readOnly = true)`, для записи — `@Transactional`
  или `Transactions.write(...)`.

### Repository

- Только доступ к данным: derived queries, `@Query`, `Specification`.
- Никакой бизнес-логики и DTO-маппинга.
- Блокировки (`@Lock(PESSIMISTIC_WRITE)`) и сортировки, влияющие на
  корректность (FEFO, порядок блокировки), живут здесь.

### Entity

- Только отображение таблицы и минимальные инварианты.
- `protected` конструктор без аргументов для JPA + публичный конструктор
  для создания.
- Не отдаётся наружу из контроллера; не содержит бизнес-сервисов.
- `@Setter` только там, где поле действительно меняется (например,
  `remainingQuantity`), иначе — `@Getter` + доменный метод.

### DTO

- Классы с `@Getter/@Setter` (Lombok) и Jakarta Validation на полях.
- Имена полей = JSON-контракт; не переименовывайте без необходимости.
- `@JsonProperty("isActive")` используется там, где фронтенд ждёт `isActive`.
- Постраничные ответы наследуют `PageResponse<T>` (`items`, `page`, `limit`, `total`).

## 5. Куда добавить новую фичу

Пример: «резервирование остатков».

1. **БД**: новая миграция `src/main/resources/db/migration/V4__stock_reservations.sql`.
2. **Entity**: `inventory/entity/StockReservationEntity.java`.
3. **Repository**: `inventory/repository/StockReservationRepository.java`.
4. **DTO**: `inventory/dto/CreateReservationRequest.java`, `ReservationResponse.java`.
5. **Service**: метод в `inventory/service/StockService.java` или новый
   `ReservationService`; транзакция и проверки — здесь.
6. **Controller**: новый эндпоинт в `InventoryController` (или отдельный
   `ReservationController`, если ручек много).
7. **Событие**: при необходимости добавить record в `events/event/InventoryEvents`
   и обработчик в `InventoryEventListener`.
8. **Тест**: интеграционный тест рядом с `DeliveryAndStockIntegrationTest`.
9. **Документация**: обновить `docs/api.md`, `docs/data-model.md` и README.

## 6. Куда не стоит складывать

- `common` — только то, что реально используется двумя и более фичами.
  Один сервис, нужный только заказам, должен лежать в `orders`, а не в `common`.
- `config` — только `@Configuration`/`@ConfigurationProperties`/`@Bean`.
  Бизнес-логика туда не попадает.
- `dto` — не место для сущностей и сервисов.
