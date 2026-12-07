# Соглашения по коду

Документ фиксирует стиль, к которому приведена кодовая база. Он не требует
форматера — достаточно придерживаться правил ниже. Если сомневаетесь,
посмотрите на соседний класс того же слоя.

## 1. Именование

| Что | Правило | Пример |
|---|---|---|
| Пакет | lowercase, без подчёркиваний | `com.bitbyte.pantry.inventory.service` |
| Класс | `UpperCamelCase`, существительное | `StockService` |
| Метод | `lowerCamelCase`, глагол | `createOrder`, `getStock` |
| Поле | `lowerCamelCase` | `remainingQuantity` |
| Константа | `UPPER_SNAKE_CASE` | `MAX_KEY_LENGTH` |
| DTO-запрос | `*Request` | `CreateOrderRequest` |
| DTO-ответ | `*Response` | `OrderResponse` |
| Страница | `*PageResponse` | `StockPageResponse` |
| Репозиторий | `*Repository` | `DishRepository` |
| Сущность | `*Entity` | `StockBatchEntity` |
| Настройки | `*Properties` | `InventoryProperties` |
| Проекция | `*Row` | `IngredientStockRow` |

Старые суффиксы `*Handler`, `*RepoDB`, `*Data` не использовать.

## 2. Пакеты и слои

- Новый код — в пакет фичи (`orders`, `inventory`, …), а не в `common`.
- `common` — только то, что используется двумя и более фичами.
- `config` — только конфигурация Spring (бины, `WebMvcConfigurer`,
  `@ConfigurationProperties`).
- Контроллер не знает о репозиториях; сервис не знает об HTTP.
- Репозиторий не содержит бизнес-проверок.

## 3. Внедрение зависимостей

Только constructor injection. Если конструктор состоит из присваиваний,
используйте Lombok:

```java
@Service
@RequiredArgsConstructor
public class CatalogService {
    private final IngredientRepository ingredientRepository;
    private final DishRepository dishRepository;
}
```

Если в конструкторе есть логика (например, `JwtService` строит ключ,
`AuthService` считает dummy-hash, `BotCommands` создаёт форматтеры),
конструктор пишется руками. Field injection (`@Autowired` на поле) не
используется.

Поля — `private final`, кроме изменяемых по смыслу (например, `Thread thread`
в `TelegramBot`).

## 4. Контроллеры

- Аннотация класса: `@RestController`, `@RequestMapping(ApiPaths.V1 + "/...")`.
- Пути методов — с ведущим слешем: `@GetMapping("/orders")`.
- Входные DTO — `@Valid @RequestBody`.
- Роль — `@RequestAttribute(AuthInterceptor.ROLE_ATTR) Role role` и
  `Roles.require(role, Roles.STAFF)`.
- Ответ — `ResponseEntity<T>`; `201` для создания, `204` для удаления.
- Никакой бизнес-логики, кроме выбора статуса и проверки роли.

```java
@PostMapping("/orders")
public ResponseEntity<OrderResponse> createOrder(
        @Valid @RequestBody CreateOrderRequest request,
        @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
    return ResponseEntity.status(HttpStatus.CREATED)
            .body(orderService.create(request, idempotencyKey));
}
```

## 5. Сервисы и транзакции

- Класс — `@Service`, зависимости — `final` + `@RequiredArgsConstructor`.
- Чтение — `@Transactional(readOnly = true)`.
- Запись — `@Transactional` или `Transactions.write(...)`, если нужно
  явно управлять границей (блокировки, события после коммита).
- Публичные методы — бизнес-операции; приватные — шаги.
- Не возвращайте Entity из публичных методов сервиса: только DTO.
- События публикуйте **после** коммита.

```java
@Transactional
public UserResponse updateUser(UUID userId, UpdateUserRequest request) {
    UserEntity user = find(userId);
    // ...
    return UserMapper.toResponse(userRepository.saveAndFlush(user));
}
```

### Когда `Transactions`, а не `@Transactional`

`Transactions` (`common/transaction`) нужен, если:

- в одной операции несколько независимых транзакций (например,
  `ExpiryMonitor` обрабатывает просрочку и уведомления отдельно);
- нужно опубликовать событие строго после коммита;
- нужен явный read-only шаблон для повторного чтения после записи.

## 6. DTO и валидация

- DTO — обычные классы с `@Getter @Setter` (Lombok), без логики.
- Jakarta Validation на полях: `@NotBlank`, `@NotNull`, `@Size`, `@Positive`,
  `@Digits`, `@Email`, `@Pattern`.
- Вложенные списки — `@Valid @NotEmpty List<@Valid @NotNull Item>`.
- Имена полей DTO — это JSON-контракт. Меняете имя — меняете API.
- Для `isActive`/`isAvailable` используйте `@JsonProperty`, чтобы фронтенд
  получал ожидаемое имя.
- Постраничные ответы наследуют `PageResponse<T>`.
- Enum-значения в JSON — через `@JsonProperty` на константах.

```java
@Getter
@Setter
public class CreateDishesRequest {
    @NotEmpty
    @Size(max = 100)
    private List<@Valid @NotNull Item> items;
}
```

## 7. Ошибки

Единственный способ вернуть бизнес-ошибку — `ApiException`:

```java
throw new ApiException(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK",
        "Недостаточно ингредиентов для создания заказа", details);
```

- `code` — стабильный `UPPER_SNAKE_CASE`, его ждёт фронтенд;
- `message` — по-русски, для пользователя;
- `details` — массив/объект с деталями (например, список полей).

`GlobalExceptionHandler` превращает исключение в единый JSON. Для ошибок
валидации DTO ничего бросать не нужно — сработает `@Valid`.

Не логируйте и не глотайте `ApiException`: её обрабатывает глобальный handler.

## 8. Логирование

- `private static final Logger log = LoggerFactory.getLogger(X.class);`
- `log.warn` — ожидаемые, но подозрительные ситуации (неудачная проверка
  подписи, недоступность Redis, повторная попытка).
- `log.error` — необработанные исключения и фоновые сбои.
- `log.info` — значимые события (загружен демо-каталог, создан админ).
- Не логируйте пароли, токены, содержимое cookie и персональные данные.
- Сообщения — по-русски, как в существующем коде.

## 9. Lombok

| Аннотация | Где |
|---|---|
| `@Getter` / `@Setter` | DTO, сущности |
| `@RequiredArgsConstructor` | сервисы, контроллеры, компоненты с final-полями |
| `@Data` | **не используем** (генерирует equals/hashCode/toString для сущностей) |
| `@Builder` | не используем, пока нет реальной потребности |

## 10. Java 25: что уже используется

- `record` для неизменяемых value-объектов (`AuthService.Session`,
  `StopListService.Reason`, `InventoryEvents`).
- `sealed interface` + pattern matching в `OrderService.Outcome`.
- Text blocks для SQL/JPQL/JSON.
- `switch`-выражения.
- `Thread.ofPlatform()` в `TelegramBot`.
- `List.getFirst()` / `getLast()`.

Новый код может использовать эти возможности, но без фанатизма: читаемость
важнее «модности».

## 11. Даты, числа, единицы

- Время — `Instant` (UTC) в БД и API; `LocalDate` — только для «дня» отчёта.
- Часовой пояс отчётов — `app.analytics.zone` (`AnalyticsProperties`).
- Количества — `BigDecimal` с `numeric(14,3)`; не `double` и не `float`.
- Единицы — `g`, `ml`, `pcs`; проверяются `@Pattern` в DTO.
- Округление — явное (`RoundingMode.FLOOR/HALF_UP/CEILING`), не по умолчанию.

## 12. Комментарии

- Комментарии — по-русски, только там, где код неочевиден: почему так,
  а не что делает строка.
- Для публичных классов и сложных методов — Javadoc (`/** ... */`).
- Не комментируйте очевидное (`// get user`).
- TODO пишите с контекстом: `// TODO(reservations): ...`, чтобы было понятно,
  к какой задаче вернуться.

## 13. Чего избегаем

- `@Autowired` на полях;
- бизнес-логики в контроллерах;
- `Entity` в ответах API;
- `double` для количеств;
- `System.out.println`;
- «магических» строк: статусы, роли, коды ошибок — только enum/константы;
- изменения старых Flyway-миграций;
- `@Transactional` на приватных методах (Spring её не применит);
- самовызова `@Transactional`-методов внутри того же класса (proxy не сработает).
