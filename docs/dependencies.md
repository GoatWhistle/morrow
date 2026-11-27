# Зависимости

> Основные зависимости витрины и API. Версии взяты из lock-файлов проекта и тегов контейнерных образов. Доступ к выбранному сервису модели настраивается отдельно.

**Читайте, если** вы проверяете лицензионную чистоту или собираете решение в своей среде ·
**Связано:** [архитектура](architecture.md) · [запуск](running.md)

---

## Из чего собран стенд?

| Компонент | Версия | Лицензия | Роль |
|---|---|---|---|
| Python | 3.12 | PSF-2.0 | Бэкенд |
| Node.js | 22 | MIT | Сборка фронтенда |
| PostgreSQL | 16 | PostgreSQL | Хранилище |
| nginx | 1.27 | BSD-2-Clause | Раздача фронтенда, прокси `/api` |

## Какие библиотеки у бэкенда?

Источник версий — `backend/uv.lock`.

| Библиотека | Версия | Лицензия | Зачем |
|---|---|---|---|
| FastAPI | 0.143.1 | MIT | HTTP API и OpenAPI |
| Pydantic | 2.14.1 | MIT | Схемы запросов и ответов |
| Pydantic AI Slim | 2.76.0 | MIT | Вызовы инструментов и структурированный ответ через Responses API |
| HTTPX2 | 2.13.1 | BSD-3-Clause | Клиент адаптера Responses |
| uvicorn | 0.54.0 | BSD-3-Clause | ASGI-сервер |
| psycopg | 3.3.9 | LGPL-3.0-only | Драйвер PostgreSQL, SQL без ORM |
| dbmate | 2.36.0 | MIT | SQL-миграции, одноразовый сервис Compose |
| claude-agent-sdk | 0.2.166 | MIT; встроенный CLI Claude Code — по условиям Anthropic | Группа `llm`, в образе при `LLM=true`. Вызов Claude для порта `LanguageModel` |
| openai-codex | 0.162.1 | Apache-2.0, вместе со встроенным `openai-codex-cli-bin` | Группа `llm`, в образе при `LLM=true`. Вызов моделей Codex для порта `LanguageModel` |
| httpx | 0.28.1 | BSD-3-Clause | Асинхронный HTTP-клиент порта `DecisionModel` (`/v1/systemone`) |

## Какие библиотеки у фронтенда?

Источник версий — `frontend/package-lock.json`.

| Библиотека | Версия | Лицензия | Зачем |
|---|---|---|---|
| React | 19.3.0 | MIT | Интерфейс |
| Vite | 8.3.4 | MIT | Сборка |
| TanStack Query | 5.104.1 | MIT | Запросы к API, кэш |
| i18next, react-i18next | 26.4.3, 17.0.16 | MIT | Тексты RU и EN |

## Какие данные использует консультация?

Сервер импортирует предложения в PostgreSQL из товарного фида Softline. У условий лицензии и цены есть дата среза. Ответы о функциях опираются на справочные фрагменты с указанием источника. Для диалога можно настроить модель через Responses или локальный Codex. [Подключение источников и модели](running.md)

## Как обновить таблицы?

```bash
cd backend && uv tree --depth 1
cd frontend && npm ls --depth=0
```

Лицензии библиотек фронтенда — `npx --yes license-checker --production --summary` из `frontend/`;
бэкенда — `uv run --with pip-licenses pip-licenses --from=mixed` из `backend/`.

---

<sub>[Оглавление документации](README.md) · [README проекта](../README.md)</sub>
