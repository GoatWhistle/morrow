<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner.dark.png">
    <img src="docs/readme/banner.light.png" alt="Morrow, помощник по выбору программных лицензий" width="880" height="200">
  </picture>
</p>

<p align="center">Morrow помогает покупателям Softline Store выбрать лицензию, узнать цену продления и обсудить условия договора с менеджером в том же чате.</p>

<p align="center">
  <!-- readme:buttons -->
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-run.dark.png"><img src="docs/readme/cta-run.light.png" alt="Запустить локально" width="224" height="44"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-docs.dark.png"><img src="docs/readme/cta-docs.light.png" alt="Документация" width="182" height="44"></picture></a>
  <!-- /readme:buttons -->
</p>

<p align="center">
  <!-- readme:status -->
  <a href="backend/src/app/catalog_data/demo.yml.xml"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-1.dark.png"><img src="docs/readme/badge-status-1.light.png" alt="демокаталог: 11 позиций" width="199" height="28"></picture></a>
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-status-2.dark.png"><img src="docs/readme/badge-status-2.light.png" alt="каталог: без ключей" width="166" height="28"></picture></a>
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
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/badge-stack-4.dark.png"><img src="docs/readme/badge-stack-4.light.png" alt="модель: DeepSeek Flash" width="191" height="28"></picture>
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
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/morrow-store.dark.png">
    <img src="docs/images/morrow-store.png" alt="Витрина Morrow с каталогом программ и чатом для выбора лицензии справа." width="880">
  </picture>
  <br>
  <sub>Витрина Softline Store и чат покупателя. Консультацию можно начать с названия программы или с описания задачи.</sub>
</p>

> **Цена в ответе относится к конкретной позиции каталога.** Новая лицензия и продление могут совпадать по названию, сроку и числу мест. Morrow проверяет код предложения и показывает ссылку на него.

## Зачем это

У компании уже есть MDaemon Messaging Server на 50 пользователей. На следующий год ей нужна подписка на обновления. Поиск по названию вернёт и новую лицензию, и продление. В каталоге Softline первой покупке соответствует код `19579`, а продлению — `19590`. Morrow уточняет тип покупки до того, как предложить цену.

По оценке Softline из задания, одна консультация перед покупкой занимает 15–30 минут. Вопросы о редакции, сроке и числе мест покупатель может решить в чате. Когда речь заходит о скидке по договору, менеджер получает вопрос вместе с уже выбранной лицензией. [Исходные оценки и результаты проверок](docs/evidence.md)

## Как это работает

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryTextColor":"#20242b","primaryBorderColor":"#a50f2d","secondaryColor":"#f0f1f3","tertiaryColor":"#f7f7f6","lineColor":"#555c65","textColor":"#20242b","noteBkgColor":"#f0f1f3","noteTextColor":"#555c65","actorBkg":"#ffffff","actorBorder":"#a50f2d","fontFamily":"Inter Variable"}}}%%
flowchart LR
    U["Вопрос покупателя"] --> M["Модель выбирает действие"]
    M --> Q["Уточнить условия"]
    Q --> U
    M --> S["Найти позицию или справку"]
    S --> V["Проверить код и источники"]
    V --> C["Показать карточку или ответ со ссылкой"]
    M --> H["Передать вопрос менеджеру"]
    H --> R["Продолжить переписку в том же чате"]
```

| Запрос покупателя | Откуда берётся ответ |
| --- | --- |
| «Сколько стоит продление на 50 пользователей?» | Из активного среза каталога. Сервер проверяет тип покупки, платформу, срок и количество, прежде чем вернуть карточку. |
| «Чем отличаются редакции PRO32?» | Из справки производителя. Рядом с утверждением о функции есть ссылка на материал для этой редакции. |
| «Какая скидка у нас по договору?» | Условия подтверждает менеджер. Он видит последние реплики, собранные требования и код выбранной позиции. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/morrow-manager.dark.png">
    <img src="docs/images/morrow-manager.png" alt="Кабинет менеджера. Слева очередь обращений, в центре переписка о продлении MDaemon, справа покупки демопрофиля." width="880">
  </picture>
  <br>
  <sub>Кабинет менеджера. Слева видна очередь обращений, в переписке сохранился вопрос о продлении MDaemon, справа открыты покупки демопрофиля.</sub>
</p>

## Попробовать за две минуты

[Запустите Morrow локально](#запуск). Для первого шага достаточно каталога. Для следующих двух подключите модель и включите [доступ менеджера](docs/running.md#как-подключить-менеджера).

1. В поиске витрины введите `19579` и добавьте позицию к сравнению. Повторите для `19590` и нажмите «Сравнить». Обе лицензии рассчитаны на 50 пользователей Windows и 12 месяцев. Во второй колонке указан тип «Продление».
2. В карточке продления нажмите «Обсудить» и спросите «У нас действующая лицензия MDaemon на 50 пользователей. Сколько стоит продлить её на год?» Сверьте код и цену ответа с карточкой.
3. В том же чате напишите «Нужна скидка по нашему договору. Передайте вопрос менеджеру». Дождитесь статуса «Ожидаем менеджера». Во второй вкладке откройте кабинет, выберите это обращение и нажмите «Подключиться к чату». Ответьте покупателю и вернитесь в его вкладку.

Для проверки подбора с нуля начните новый диалог с запроса о защите компьютеров с Windows. [Вопросы для проверки и ожидаемые результаты](docs/for-jury.md)

## Результаты

| Проверка | Результат | Условия |
| --- | --- | --- |
| Первая покупка и продление MDaemon | Новая лицензия стоит 101 171 ₽, продление на тот же срок и 50 пользователей — 50 585 ₽. | Срез для локального запуска от 25 ноября 2026 года. Суммы можно сверить в [исходном XML](backend/src/app/catalog_data/demo.yml.xml). |
| Ответ менеджера в чате покупателя | Сообщение дошло до покупателя и сохранилось после перезагрузки вкладки. | Шесть браузерных прогонов с тестовой моделью, на русском и английском, в настольном Chromium и эмуляции Android и iOS. |
| Интеграция с DeepSeek | API вернул цену конкретной позиции со ссылкой из PostgreSQL. | [Интеграционный тест](backend/tests/integration/e2e/test_deepseek_consultation.py) использует локальный HTTP-сервер, который воспроизводит ответы провайдера. |

Для оценки качества подбора подготовлены 24 диалога. Порог составляет 20 полностью пройденных диалогов и ноль расхождений в ценах, доступности и ссылках. Полный результат для текущей модели пока не опубликован. [Методика проверки](docs/validation-plan.md)

<details>
<summary>Как проверить данные каталога и повторить проверки</summary>

После запуска откройте [поиск по коду 19590](http://localhost:8000/api/v1/catalog/offers?q=19590). В массиве `offers` найдите эту позицию и сверьте `price_rub` с ценой в интерфейсе. Для исторического сравнения используйте дату среза из [протокола](docs/evidence.md).

Сценарий доставки сообщения и восстановления после перезагрузки описан в [браузерном тесте](frontend/e2e/manager-handoff.spec.ts). Для отдельной проверки поиска и переписки по API используйте [команды интеграционных тестов](docs/running.md#проверки).

</details>

## Запуск

Из корня репозитория выполните две команды. Понадобится Docker с Compose v2 и Buildx.

```sh
docker buildx bake
docker compose up -d
```

Откройте [магазин](http://localhost:8080/). Для разговора от лица менеджера откройте [кабинет](http://localhost:8080/manager) во второй вкладке. При первом запуске Compose применит миграции и загрузит каталог. Если исходного фида нет, импортёр возьмёт 11 позиций из комплекта поставки. Поиск и сравнение работают без ключа модели.

<details>
<summary>Как включить консультации и ответы менеджера</summary>

Для чата скопируйте [.env.example](.env.example) в `.env`, если файла ещё нет, и заполните `DEEPSEEK_API_KEY`. В этой сборке по умолчанию задан `DEEPSEEK_MODEL=deepseek-flash`.

Для локальной проверки на тестовых данных добавьте `MANAGER_DEMO_ACCESS=true` в корневой `.env`. В этом режиме кабинет открывается без пароля. Для доступа по ключу задайте `MANAGER_ACCESS_KEY` и оставьте деморежим выключенным. После изменения настроек контейнерного API выполните `docker compose up -d --force-recreate backend`.

[Настройки каталога, модели и голосового ввода](docs/running.md)

</details>

## Устройство

Витрина и кабинет менеджера написаны на React и TypeScript. FastAPI обслуживает каталог, консультации и переписку. PostgreSQL хранит версии каталога, фрагменты справки, состояние диалогов и сообщения менеджера.

| Документ | Что в нём можно проверить |
| --- | --- |
| [Архитектура](docs/architecture.md) | Какие решения принимает модель и где сервер сверяет товар и источник. |
| [HTTP API](docs/api.md) | Как отправить ход, повторить запрос и продолжить переписку после передачи. |
| [Документация проекта](docs/README.md) | Маршрут проверки, ограничения пилота, технические решения и материалы интерфейса. |

## Ограничения

Подбор по описанию задачи охватывает почтовые серверы и защиту рабочих станций. Цены и наличие зависят от даты среза. Скидку по индивидуальному договору уточняет менеджер. Покупатель может перейти из карточки в магазин поставщика. Оформление КП, счёта и оплаты в Morrow пока не реализовано. [Границы пилота](docs/limitations.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/mark.dark.png">
    <img src="docs/readme/mark.light.png" alt="" width="32" height="32">
  </picture>
  <br>
  <sub>Morrow для трека «Клиентские сценарии», 2026</sub>
</p>
