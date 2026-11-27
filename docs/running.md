# Запуск Morrow

Для запуска нужны Docker с Compose v2 и Buildx. Из корня репозитория выполните:

```bash
docker buildx bake
docker compose up -d
docker compose ps -a
docker compose logs catalog
```

Откройте [интерфейс](http://localhost:8080). OpenAPI доступен на [бэкенде](http://localhost:8000/openapi.json). PostgreSQL хранится в именованном томе. Одноразовые сервисы `migrate` и `catalog` применяют миграции и импортируют каталог до старта API.

## Каталог и модель

Импортёр ищет `data/Mindbox.yml.gz.xml`. С полным организаторским фидом доступен поиск по всему каталогу. Чистый клон без файла запускается с небольшим проверочным срезом реальных SKU, включая MDaemon, PRO32 и позицию с ценой по запросу. Отдельный сервис `catalog-refresh` обновляет фид раз в сутки по официальному URL. Новый срез публикуется одной транзакцией.

Для запуска только на малом срезе с отдельным томом используйте:

```bash
COMPOSE_PROJECT_NAME=morrow-demo docker buildx bake
CATALOG_FEED_PATH=/catalog/demo-only.xml docker compose -p morrow-demo up -d frontend backend
```

Ручная загрузка локального XML или gzip после запуска:

```bash
docker compose run --rm catalog python -m app.catalog_import /catalog/Mindbox.yml.gz.xml
```

Для консультаций нужна модель. Для подключения Responses задайте в `.env` `LANGUAGE_MODEL=responses`, `RESPONSES_BASE_URL` с префиксом API и `RESPONSES_MODEL`. Добавьте `RESPONSES_API_KEY`, если шлюз требует аутентификацию. Для стандартного URL OpenAI ключ обязателен. Compose передаёт настройки бэкенду. При недоступности модели чат показывает ошибку с повтором запроса.

## Проверки

```bash
cd backend
uv sync
uv run ruff check .
uv run mypy .
uv run pytest tests/unit
```

```bash
cd frontend
npm ci
npm run verify
```

Сценарии проверяются через запущенный API с подключённой моделью и полным фидом. Команда, эталон и порог описаны в [плане валидации](validation-plan.md).

На Docker-хосте опубликуйте фронтенд через существующий HTTPS-прокси на порт `FRONTEND_PORT`. Бэкенд и PostgreSQL обслуживают внутренние запросы. Для публикации нужны доступ к хосту и адрес стенда.

## Интерфейс и дизайн-витрина

В каталоге `frontend/` команда `npm run verify:full` дополнительно запускает браузерные проверки Playwright. Статическая витрина и каталог компонентов открываются отдельно на порту 4187. [Запуск дизайн-витрины](../README.md#дизайн-витрина)
