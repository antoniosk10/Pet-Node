# Лог обучения PulseDesk

Антон проходит программу Middle Fullstack на pet-проекте PulseDesk. Код пишет сам. Проверка дня заканчивается списком правок. Схема БД в каждом задании либо меняется явно, либо остаётся как есть.

## Сейчас

Неделя 5, день 1 закрыт: у задачи есть `priority` и `dueDate`.

Миграция применена, seed прогнан. `POST` без `priority` даёт `MEDIUM`. `URGENT` и битая дата — `400`. `PATCH` с `dueDate: null` очищает срок. `VIEWER` по-прежнему получает `403`.

Дальше: день 2 недели 5, когда будет запрос на следующее задание. Фильтры, пагинация, комментарии и audit ещё впереди.

Отложено: неделя 11 — логирование в `AllExceptionsFilter` через `Logger`. Неделя 12 — GlitchTip, DSN только из env.

## Как устроена работа

- Неделя 1–3 закрыты: каркас, Prisma, CRUD задач, JWT.
- Неделя 4: изоляция workspace и роли. Дни 1–6 закрыты.
- Политика недели 4: чужой или несуществующий ресурс — `404`. Нехватка роли при membership — `403`.
- `npm run dev` один раз гоняет lint API через `start:dev`. Watch после старта lint не повторяет.

## Неделя 1. Каркас

Собраны монорепо, Docker Compose (Postgres 16, Redis 7), Nest `GET /health`, Vite React, README, ADR-001, CI.

Что закрепилось: API и web — разные приложения; конфиг из корневого `.env`; healthcheck Compose.

## Неделя 2. Данные и задачи

Prisma, модели `User`, `Workspace`, `WorkspaceMember`, `Project`, `Task`. CRUD `/tasks`. DTO, `ValidationPipe`, `AllExceptionsFilter`. Seed.

Что закрепилось: схема живёт в `schema.prisma`, клиент генерируется; пароль в seed хранится как argon2-хеш; фильтр сначала глотал 500, пока не добавили лог.

## Неделя 3. Auth

Register, login, refresh, logout. Access — JWT с `sub = user.id`. Refresh — случайная строка, в базе только SHA-256. `AuthGuard` читает `Authorization: Bearer`, кладёт `request.user`. E2e на auth. Lint на старте API.

Что закрепилось:

- сырой refresh отдаётся один раз, в `tokenHash` пишется хеш;
- из SHA-256 нельзя восстановить токен, сервер сравнивает хеши;
- `@Injectable()` нужен, чтобы Nest внедрил зависимости в конструктор;
- `import type` стирается при компиляции, для `instanceof` нужен обычный импорт;
- тестовых пользователей удаляют в `afterAll`, не в `beforeAll`.

## Неделя 4. Workspace и роли

### День 1. Свои workspace

`GET /auth/me`, `POST /workspaces`, `GET /workspaces`. Создание пишет `Workspace` и `WorkspaceMember` с ролью `OWNER`. Список только своих комнат.

### День 2. Одна комната

`GET /workspaces/:id` и `GET /workspaces/:id/members`. Нет membership — `404`. В списке участников `id` — id пользователя.

### День 3. Приглашения

Таблица `WorkspaceInvite`. `POST /workspaces/:id/invites`, `POST /invites/accept`. Токен как refresh: сырой в ответе, SHA-256 в `tokenHash`. Срок 7 дней, одноразовый. `OWNER` через invite не выдаётся. Тело проверяется DTO.

Что закрепилось: `@Body('role')` ValidationPipe не проверяет; нужен класс DTO. Пайп видит класс через `emitDecoratorMetadata`.

### День 4. Guard роли

`@RequireWorkspaceRole` пишет роли в metadata через `SetMetadata`. `WorkspaceRoleGuard` читает их через `Reflector`. Нет `@Injectable()` — `this.reflector` был `undefined`.

### День 5. Задачи внутри workspace

Задача принадлежит проекту, проект — workspace. `VIEWER` читает, писать не может. `GET /tasks` сначала грузил все задачи и фильтровал в памяти, потом стал одним запросом с `some: { userId }`.

Что закрепилось:

- `where` фильтрует читаемую модель, `some` проверяет список связанных строк;
- SQL-аналог `some` — `EXISTS`;
- на `PATCH` новый `projectId` и `assigneeId` проверяются так же, как на создании.

### День 6. Удаление участника

`DELETE /workspaces/:id/members/:userId` за `AuthGuard` и `WorkspaceRoleGuard`. Удаляется `:userId`. `OWNER` снимает других, `ADMIN` снимает `MEMBER` и `VIEWER`, `MEMBER` и `VIEWER` выходят сами. Последний `OWNER` — 409.

Что закрепилось: проверки в сервисе пишутся ранним выходом. E2e изоляции поднимает двух пользователей в `beforeAll` и удаляет их в `afterAll`.

## Журнал

### 2026-12-28

Заведён этот лог. Зафиксированы недели 1–4 и незакрытый день 6.

### 2026-12-28. Проверка дня 6

Маршрут удаления есть, строка `WorkspaceMember` не удаляется. `WorkspaceRoleGuard` на `DELETE` не повешен. В `hasRightToRemove` одинаковая роль у `MEMBER` и `VIEWER` проходит. Запрет последнего `OWNER` уже отвечает 409. E2e для пользователя B проверяет 404 и списки, фикстура без `OWNER`.

Остановились на списке правок. День не закрыт.

### 2026-12-28. Повторная проверка дня 6

Guard на `DELETE` повешен. A в e2e стал `OWNER`, `npm run test:e2e` зелёный. Удаление снимает текущего пользователя, а не `:userId`. `MEMBER` и `VIEWER` по-прежнему могут снять участника той же роли.

Остановились на двух правках. День не закрыт.

### 2026-12-28. День 6 закрыт

Удаление снимает `:userId`. `MEMBER` и `VIEWER` не снимают других. Проверены 401, 403, 404, выход `VIEWER` и 409 последнего `OWNER`. `npm run test:e2e` зелёный.

Остановились на закрытой неделе 4.

### 2026-12-29

Выдан день 1 недели 5: `priority` и `dueDate` у задачи, миграция и DTO. Фильтры и пагинация ещё не в этом дне.

Остановились на задании дня 1. Код Антон пишет сам.

### 2026-12-29. Seed после правки

Разобрали: правка `seed.ts` базу не меняет. После миграции seed запускают командой `npm run prisma:seed`. Скрипт сначала удаляет workspace и пользователей, потом создаёт данные заново.

Остановились на дне 1 недели 5. День ещё не проверяли.

### 2026-12-29. День 1 недели 5 закрыт

Схема, DTO и ответы отдают `priority` и `dueDate`. Проверены дефолт `MEDIUM`, `400` на `URGENT`, очистка `dueDate` и `403` у `VIEWER`.

Остановились на закрытом дне 1. Список правок пуст.
