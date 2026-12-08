# Разработка

## 1. Требования

| Инструмент | Версия | Проверка |
|---|---|---|
| JDK | 25 | `java -version` |
| Maven | 3.10+ (wrapper) | `./mvnw -v` |
| Docker | для PostgreSQL/Redis и тестов | `docker info` |
| Node.js | 20+ (для фронтенда) | `node -v` |

Важно: проект собирается под Java 25. Если `java -version` показывает 17
(частая ситуация на macOS), задайте `JAVA_HOME` явно:

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
export PATH="$JAVA_HOME/bin:$PATH"
```

Проверить установленные JDK: `/usr/libexec/java_home -V`.

## 2. Инфраструктура

PostgreSQL и Redis поднимаются одной командой:

```bash
docker compose up -d
```

Проверка:

```bash
docker compose ps
docker compose logs -f postgres redis
```

Остановить:

```bash
docker compose down
```

Удалить данные вместе с контейнерами:

```bash
docker compose down -v
```

Параметры по умолчанию совпадают с `compose.yaml`: база `UmirFlagman`,
пользователь `admin`, пароль `123456`, Redis на `6379`.

## 3. Конфигурация

```bash
cp .env.example .env
```

Spring Boot читает `.env` из рабочей директории
(`spring.config.import=optional:file:.env[.properties]`), переменные окружения
ОС имеют приоритет.

Ключевые переменные:

| Переменная | Назначение |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT` | Redis |
| `JWT_SIGNING_KEY` | ключ подписи JWT, в проде обязателен свой |
| `JWT_ACCESS_TTL`, `REFRESH_TOKEN_TTL` | время жизни токенов |
| `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE` | cookie refresh-токена |
| `CORS_ALLOWED_ORIGINS` | origins для локального фронтенда |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | первый администратор |
| `SEED_ENABLED` | демо-каталог и поставка при пустой БД |
| `SIMULATOR_ENABLED` | встроенный генератор заказов/поставок |
| `EXPIRY_WARNING_HOURS`, `AUTO_WRITE_OFF` | политика сроков годности |
| `INVITE_BASE_URL`, `INVITE_TTL` | приглашения |
| `APP_TIMEZONE` | часовой пояс отчётов |
| `DEPLOYMENT_MODE` | `self_hosted` (по умолчанию) или `cloud` |
| `DEPLOYMENT_ACTIVATION_REQUIRED` | требовать активацию и статусы центрального реестра |
| `RESTAURANT_ID`, `ORG_ID` | tenant инстанса (`Org ID`) |
| `REGISTRY_URL`, `SUPPORT_URL` | реестр аккаунтов и ссылка на поддержку |
| `OFFLINE_TTL`, `OFFLINE_GRACE` | сколько жить без связи и grace period |
| `REGISTRY_SYNC_ENABLED`, `REGISTRY_SYNC_INTERVAL_MS` | периодическая синхронизация статусов |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_POLLING` | Telegram |

Все настройки приложения сгруппированы под `app.*` и описаны в
`src/main/resources/application.properties`.

## 4. Запуск бэкенда

```bash
./mvnw spring-boot:run
```

Приложение поднимется на `http://localhost:8000`. При первом запуске:

1. Flyway создаст схему из `db/migration`.
2. `AdminBootstrap` создаст администратора из `ADMIN_EMAIL`/`ADMIN_PASSWORD`,
   если администраторов ещё нет.
3. При `SEED_ENABLED=true` загрузятся демо-ингредиенты, блюда и поставка.

Проверка:

```bash
curl http://localhost:8000/api/v1/ingredients
```

Ожидаемо: `401 UNAUTHORIZED` — эндпоинт требует токен. Это нормально.

## 5. Запуск фронтенда

```bash
npm --prefix client install
cp client/.env.example client/.env.local
npm --prefix client run dev
```

Vite на `http://localhost:5173` проксирует `/api` на `:8000`.
Для сборки фронтенда в ресурсы бэкенда:

```bash
npm --prefix client run build:backend
```

## 6. Тесты

Все тесты:

```bash
./mvnw test
```

Требуется запущенный Docker: `IntegrationTest` использует Testcontainers
(PostgreSQL 17 + Redis 7). Тесты не зависят от вашего `.env` — параметры
заданы в `@SpringBootTest(properties = ...)`.

Только быстрые unit-тесты (без Docker):

```bash
./mvnw test -Dtest='PagingTest,HashesTest,EnumsTest,TelegramDataValidatorTest'
```

Один интеграционный тест:

```bash
./mvnw test -Dtest=OrderIntegrationTest
```

Запустить конкретный метод:

```bash
./mvnw test -Dtest=OrderIntegrationTest#createsOrderAndWritesOffStock
```

Что покрыто:

- `AuthIntegrationTest` — регистрация, вход, refresh, роли;
- `AdminIntegrationTest` — пользователи, приглашения, роли, блокировка;
- `CatalogIntegrationTest` — ингредиенты и блюда;
- `DeliveryAndStockIntegrationTest` — поставки и остатки;
- `OrderIntegrationTest` — заказы, FEFO, идемпотентность;
- `ConcurrentOrdersTest` — параллельные заказы;
- `ExpiryMonitorTest` — списание просрочки;
- `StopListAndExclusionsTest` — стоп-лист и исключения ингредиентов;
- `OffersIntegrationTest` — горячие предложения;
- `ManagerAnalyticsTest` — отчёты и прогнозы;
- `TelegramIntegrationTest` — подпись Telegram и привязка;
- `PantryApplicationTests` — загрузка контекста.

## 7. Сборка

```bash
./mvnw clean package -DskipTests
java -jar target/pantry-0.0.3-SNAPSHOT.jar
```

Docker-образ:

```bash
npm --prefix client run build:backend   # если нужен фронтенд внутри jar
docker build -t pantry .
docker run --rm -p 8000:8000 --env-file .env pantry
```

## 8. Типовые задачи

### Добавить REST-эндпоинт

1. DTO в `feature/dto` (Request/Response).
2. Метод в `feature/service` с бизнес-логикой и транзакцией.
3. Метод в `feature/controller` с `@GetMapping/@PostMapping` и проверкой роли.
4. Интеграционный тест в `src/test/java/com/bitbyte/pantry`.
5. Обновить `docs/api.md`.

### Добавить поле в БД

1. Новая миграция `V5__short_description.sql` (нумерация строго по возрастанию).
2. Поле в `*Entity`.
3. Маппинг в DTO/сервисе.
4. Тест.

Никогда не редактируйте уже применённые миграции: Flyway проверяет контрольные
суммы (`validate`). Для локальной пересборки схемы можно удалить volume
(`docker compose down -v`), но в общем случае — только новая миграция.

### Добавить настройку

1. `@ConfigurationProperties`-record в `feature/config`.
2. Значение и переменная окружения в `application.properties`.
3. Инжектировать properties в сервис (constructor injection).
4. При необходимости — `@DefaultValue`, чтобы тесты работали без `.env`.

### Добавить SSE-событие

1. Record в `events/event/InventoryEvents`.
2. Публикация из сервиса после коммита.
3. Обработчик в `InventoryEventListener` (`@Async @EventListener`).
4. DTO в `events/dto`, публикация в `SseBroadcaster`.
5. Описание в `docs/api.md` и README.

### Добавить команду Telegram-бота

1. Пункт в `BotCommands.MENU`.
2. Ветка в `switch` метода `handle`.
3. Приватный метод с обращением к существующему сервису (не к репозиторию
   напрямую, если есть сервис).
4. Тест не обязателен, но проверьте вручную с реальным ботом.

## 9. Отладка

| Симптом | Что проверить |
|---|---|
| `UnknownHostException` / connection refused | `docker compose ps`, порты 5432/6379 |
| `Flyway validate failed` | не менялись ли старые миграции; при необходимости `down -v` |
| `401 UNAUTHORIZED` на все запросы | заголовок `Authorization: Bearer <accessToken>`, срок жизни токена |
| `403 FORBIDDEN` | роль пользователя и `Roles.require` в контроллере |
| `500` при сериализации | `open-in-view=false`: не отдавайте Entity с Lazy-связями |
| CORS-ошибка в браузере | `CORS_ALLOWED_ORIGINS`, `allowCredentials` |
| refresh-cookie не сохраняется | `AUTH_COOKIE_SECURE=false` для http, `SameSite=Lax` |
| Telegram Login не работает на localhost | Telegram не принимает localhost, нужен домен в BotFather |
| SSE не обновляется | прокси не должен буферизовать `text/event-stream`; смотрите heartbeat |

Логи приложения — в консоли. Для SQL:

```properties
spring.jpa.show-sql=true
```

(не коммитьте это изменение).

## 10. Полезные команды

```bash
# пересобрать только main без тестов
./mvnw -DskipTests compile

# проверить компиляцию тестов
./mvnw -DskipTests test-compile

# список зависимостей
./mvnw dependency:tree

# форматирование импортов вручную не требуется,
# но стиль описан в docs/code-style.md
```
