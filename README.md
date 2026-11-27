<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner.dark.png">
    <img src="docs/readme/banner.light.png" alt="Morrow" width="880" height="200">
  </picture>
</p>

<p align="center">Помощник покупателя Softline Store. Подбирает лицензию по задаче и объясняет условия конкретной позиции в каталоге.</p>

<p align="center">
  <!-- readme:buttons -->
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-run.dark.png"><img src="docs/readme/cta-run.light.png" alt="Запустить локально" width="224" height="44"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-docs.dark.png"><img src="docs/readme/cta-docs.light.png" alt="Документация" width="182" height="44"></picture></a>
  <!-- /readme:buttons -->
</p>

<p align="center">
  <!-- readme:status -->
  <a href="#результаты"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-1.dark.png"><img src="docs/readme/badge-status-1.light.png" alt="браузерные проверки: 38 из 38" width="239" height="28"></picture></a>
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-2.dark.png"><img src="docs/readme/badge-status-2.light.png" alt="каталог: без ключей" width="166" height="28"></picture></a>
  <br>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-3.dark.png"><img src="docs/readme/badge-status-3.light.png" alt="интерфейс: RU и EN" width="161" height="28"></picture>
  <a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-4.dark.png"><img src="docs/readme/badge-status-4.light.png" alt="код: MIT" width="89" height="28"></picture></a>
  <!-- /readme:status -->
</p>

<p align="center">
  <!-- readme:stack -->
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-1.dark.png"><img src="docs/readme/badge-stack-1.light.png" alt="витрина: React и TypeScript" width="213" height="28"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-2.dark.png"><img src="docs/readme/badge-stack-2.light.png" alt="API: FastAPI" width="111" height="28"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-3.dark.png"><img src="docs/readme/badge-stack-3.light.png" alt="каталог: PostgreSQL 16" width="185" height="28"></picture>
  <br>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-4.dark.png"><img src="docs/readme/badge-stack-4.light.png" alt="модель: Codex / Responses" width="211" height="28"></picture>
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-5.dark.png"><img src="docs/readme/badge-stack-5.light.png" alt="запуск: Docker Compose" width="193" height="28"></picture>
  <!-- /readme:stack -->
</p>

<p align="center">
  <!-- readme:nav -->
  <a href="#зачем-это"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-1.dark.png"><img src="docs/readme/badge-nav-1.light.png" alt="Зачем это" width="92" height="26"></picture></a>
  <a href="#как-это-работает"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-2.dark.png"><img src="docs/readme/badge-nav-2.light.png" alt="Как это работает" width="137" height="26"></picture></a>
  <a href="#попробовать-за-две-минуты"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-3.dark.png"><img src="docs/readme/badge-nav-3.light.png" alt="Попробовать" width="111" height="26"></picture></a>
  <br>
  <a href="#результаты"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-4.dark.png"><img src="docs/readme/badge-nav-4.light.png" alt="Результаты" width="100" height="26"></picture></a>
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-5.dark.png"><img src="docs/readme/badge-nav-5.light.png" alt="Запуск" width="71" height="26"></picture></a>
  <a href="#устройство"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-6.dark.png"><img src="docs/readme/badge-nav-6.light.png" alt="Устройство" width="100" height="26"></picture></a>
  <a href="#ограничения"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-nav-7.dark.png"><img src="docs/readme/badge-nav-7.light.png" alt="Ограничения" width="111" height="26"></picture></a>
  <!-- /readme:nav -->
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/morrow-live-store.dark.png">
    <img src="docs/images/morrow-live-store.png" alt="Витрина Softline Store и чат Morrow. В ответе о цене видны источник и карточка MDaemon на 50 пользователей." width="880">
  </picture>
  <br>
  <sub>Локальный стенд, 27 ноября 2026. Покупатель спросил о позиции 19579. Morrow показал цену из загруженного каталога — 101 143 ₽ — и ссылку на предложение.</sub>
</p>

> **Цену в ответе можно проверить.** Модель выбирает факт о товаре, а сервер подставляет сумму и ссылку из записи с тем же идентификатором. Дата среза указана в карточке.

## Зачем это

По данным организатора, консультация перед покупкой занимает 15–30 минут. Один из типичных вопросов — сколько стоит почтовый сервер на 50 пользователей. Даже при известном названии сумма зависит от того, покупает ли компания лицензию впервые или продлевает действующую. [Данные задачи и результаты проверок](docs/evidence.md)

Для MDaemon на год в проверенном срезе это две разные позиции. У новой лицензии код `19579` и цена 101 143 ₽, у продления — `19590` и 50 571 ₽. В чате можно уточнить тип покупки, а в магазине — сверить оба предложения рядом. [Сравнение на стенде](docs/images/morrow-compare.png)

## Как это работает

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryTextColor":"#20242b","primaryBorderColor":"#a50f2d","secondaryColor":"#f0f1f3","tertiaryColor":"#f7f7f6","lineColor":"#555c65","textColor":"#20242b","noteBkgColor":"#f0f1f3","noteTextColor":"#555c65","actorBkg":"#ffffff","actorBorder":"#a50f2d","fontFamily":"Inter Variable"}}}%%
flowchart LR
    A["Название, код или задача"] --> B["Условия покупки"]
    B --> C{"Хватает сведений?"}
    C -->|Нет| D["Уточняющий вопрос"]
    D --> B
    C -->|Да| E["Поиск в каталоге и справке"]
    E --> F{"Есть подтверждение?"}
    F -->|Да| G["Карточка или ответ с источником"]
    F -->|Нет| H["Сообщение о границе подбора"]
```

| Условия покупки | Подбор лицензии | Ответ о продукте |
| --- | --- | --- |
| Диалог сохраняет срок, количество мест и тип покупки. Клиент может изменить одно условие в следующей реплике. | Сервер сверяет выбранную позицию с последней выдачей и подтверждёнными требованиями. | Для вопроса о цене берётся запись SKU, для вопроса о функции — фрагмент справки производителя. У каждого факта есть источник. |

## Попробовать за две минуты

После [локального запуска](#запуск) откройте магазин. Для шага с чатом подключите модель.

| Шаг | Что сделать | Что увидите |
| --- | --- | --- |
| 1 | Введите `19579` в поиск магазина. | Лицензия MDaemon Messaging Server на год для 50 пользователей. |
| 2 | Нажмите «Обсудить». В поле ввода задайте вопрос «Сколько стоит лицензия MDaemon с кодом 19579?». | Ответ с ценой и источником. В карточке можно проверить срок, число мест и дату среза. |
| 3 | Добавьте товар к сравнению. Найдите `19590`, добавьте его и нажмите «Сравнить». | В таблице рядом видны условия первой покупки и продления. |

Для второго сценария начните новый чат со слов «Нужна защита 50 рабочих компьютеров с Windows на год». Затем уточните, нужен ли контроль приложений. [Маршрут для жюри](docs/for-jury.md) · [Карта требований](docs/requirements-map.md) · [Чат на телефоне](docs/images/morrow-mobile-chat.png)

## Результаты

| Что проверили | Результат | Как проверяли |
| --- | --- | --- |
| Уточнение и цена на живой модели | 2 из 2 контрольных запросов получили ожидаемый ответ | На стенде агент уточнил тип покупки MDaemon и вернул цену позиции `19579`. Сумму сверили с API каталога. |
| Работа интерфейса | 38 из 38 браузерных проверок прошли | Chromium на компьютере, Android в эмуляции Chromium и iPhone в WebKit. Проверяли в том числе сравнение, повтор запроса и сохранение черновика. |

Два запроса подтверждают работу подключения. Для оценки качества подбора зафиксированы 24 диалога и порог в 20 успешных. Итогового прогона этого набора на живой модели пока нет. [Методика, базовая линия и пороги](docs/validation-plan.md)

<details>
<summary>Повторить браузерную проверку</summary>

При запущенной витрине выполните из каталога `frontend/`:

```bash
npm ci
npx playwright install chromium webkit
E2E_BASE_URL=http://127.0.0.1:8080 npx playwright test
```

В PowerShell задайте адрес через `$env:E2E_BASE_URL='http://127.0.0.1:8080'`, затем выполните `npx playwright test`. Подставьте свой порт, если меняли `FRONTEND_PORT`. Сценарии ошибок воспроизводятся с тестовыми ответами API.

</details>

## Запуск

Из корня репозитория с установленными Docker Compose и Buildx:

```sh
docker buildx bake
docker compose up -d
```

По умолчанию [магазин](http://localhost:8080) открывается на порту 8080, [схема API](http://localhost:8000/openapi.json) — на 8000. Каталог и сравнение доступны сразу после импорта. Для консультаций настройте Responses или запустите API под пользователем Windows с активным входом в Codex. [Настройка модели и каталога](docs/running.md)

<details>
<summary>Данные и параметры стенда</summary>

PostgreSQL хранит каталог в именованном томе. При первом запуске импортёр читает `data/Mindbox.yml.gz.xml`. Если файла нет, он загружает девять демонстрационных позиций. Сервис обновления проверяет фид Softline раз в сутки. Порты задаются в корневом `.env` переменными `FRONTEND_PORT` и `BACKEND_PORT`.

</details>

## Устройство

React показывает витрину и переписку, FastAPI ведёт диалог и проверяет ответы модели. PostgreSQL хранит предложения, поисковый индекс, справочные фрагменты и состояние консультации.

| Документ | Что в нём |
| --- | --- |
| [Архитектура](docs/architecture.md) | Как модель вызывает поиск и как сервер проверяет рекомендацию |
| [API](docs/api.md) | Контракты каталога и чата, повтор хода после ошибки |
| [Дизайн-система](docs/design-system.md) | Компоненты, светлая и тёмная темы, запуск отдельной дизайн-витрины |

## Ограничения

- **Подбор по задаче** охватывает почтовые серверы и защиту рабочих станций. Поиск по названию и коду использует весь импортированный каталог.
- **Цена и наличие** относятся к дате среза. Окончательные условия покупатель уточняет в магазине.
- **Оформление сделки** остаётся за поставщиком. Morrow помогает выбрать товар и перейти к предложению. Формирование КП и выставление счёта находятся за пределами прототипа. [Границы проверки](docs/limitations.md)


<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/mark.dark.png">
    <img src="docs/readme/mark.light.png" alt="" width="32" height="32">
  </picture>
  <br>
  <sub>Morrow · Трек «Клиентские сценарии» · 2026</sub>
</p>
