<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner.dark.png">
    <img src="docs/readme/banner.light.png" alt="Morrow" width="880" height="200">
  </picture>
</p>

<p align="center">Помощник по выбору ПО для покупателей Softline Store. Покупатель уточняет условия лицензии в чате, а при передаче менеджер продолжает тот же разговор.</p>

<p align="center">
  <!-- readme:buttons -->
  <a href="https://morrow.goatwhistle.ru/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-live.dark.png"><img src="docs/readme/cta-live.light.png" alt="Открыть стенд" width="182" height="44"></picture></a>
  <a href="#запуск"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-run.dark.png"><img src="docs/readme/cta-run.light.png" alt="Запустить локально" width="224" height="44"></picture></a>
  <a href="docs/README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/cta-docs.dark.png"><img src="docs/readme/cta-docs.light.png" alt="Документация" width="182" height="44"></picture></a>
  <!-- /readme:buttons -->
</p>

<p align="center">
  <!-- readme:status -->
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
</p>

## Зачем это

У одного продукта могут быть разные артикулы для первой покупки и продления. Например, у MDaemon на 50 пользователей на год в проверочном каталоге это `19579` и `19590`. Morrow уточняет тип покупки, показывает условия конкретной позиции и даёт ссылку, по которой покупатель может их сверить.

По оценке из задания Softline, консультация перед покупкой занимает 15–30 минут. Когда для ответа нужен человек, менеджер получает уже собранные условия и историю диалога. [Исходные оценки и результаты проверок](docs/evidence.md)

## Как это работает

| Действие покупателя | Что делает Morrow |
| --- | --- |
| Называет программу, вводит артикул или открывает чат из карточки | Находит позицию в каталоге. Если на выбор влияют редакция, срок или число мест, уточняет недостающее условие. |
| Описывает задачу | Собирает требования, ищет подходящую лицензию и показывает карточку с источником. Для вопросов о возможностях продукта ищет сведения в справке. |
| Входит в демопрофиль и спрашивает о продлении | Учитывает синтетические покупки профиля. Покупатель может уточнить, какую лицензию он хочет продлить. |
| Продолжает разговор с менеджером | Менеджер видит историю, причину передачи и условия заказа. Его ответ появляется в исходном чате покупателя. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/morrow-manager.dark.png">
    <img src="docs/images/morrow-manager.png" alt="Кабинет менеджера. Слева очередь обращений, в центре переписка о продлении MDaemon, справа покупки демопрофиля." width="880">
  </picture>
  <br>
  <sub>Менеджер открыл обращение о продлении MDaemon и уточнил срок. В переписке видны реплики до и после передачи.</sub>
</p>

## Попробовать за две минуты

1. Откройте магазин и найдите `19579`. Добавьте лицензию к сравнению, затем найдите и добавьте `19590`. Откройте сравнение и проверьте, чем отличаются условия покупки.
2. При подключённой модели нажмите «Обсудить» в карточке. Спросите, сколько стоит лицензия, и сверьте цену со ссылкой в ответе. Для подбора с нуля откройте новый чат и выберите «Подобрать по задаче».
3. Когда модель передаст вопрос, откройте кабинет менеджера во второй вкладке. Выберите обращение из группы «Ожидают ответа», подключитесь к чату и ответьте. Вернитесь во вкладку покупателя и проверьте доставку. [Настройка доступа](docs/running.md#как-подключить-менеджера) · [Маршрут проверки](docs/for-jury.md)

## Результаты

| Что проверили | Что подтвердили |
| --- | --- |
| Проверка предыдущей версии | В двух контрольных запросах по MDaemon агент уточнил тип покупки и вернул цену из каталога. Полный набор из 24 диалогов остаётся отдельной проверкой качества подбора. |
| Передача обращения | Один сквозной сценарий прошёл в браузере на компьютере и в эмуляции Android и iOS, для русского и английского интерфейсов. Менеджер получил историю, отправил ответ, покупатель увидел его после перезагрузки. |
| Рабочее место | При очереди из 28 тестовых обращений список прокручивался независимо от диалога. В обеих темах поле ответа оставалось у нижнего края окна. |

Даты, условия и границы прогонов приведены в [протоколе](docs/evidence.md). Кадры обеих сторон разговора собраны в [галерее](docs/images/README.md).

## Запуск

Понадобятся Docker с Compose v2 и Buildx. Выполните из корня репозитория:

```sh
docker buildx bake
docker compose up -d
```

По умолчанию [магазин](http://localhost:8080/) и [кабинет менеджера](http://localhost:8080/manager) работают на порту 8080. [OpenAPI](http://localhost:8000/openapi.json) доступен на 8000. При первом запуске Compose применяет миграции и импортирует каталог. Без внешнего фида поставляется проверочный срез из 11 позиций.

Поиск и сравнение работают без ключей. Консультант использует DeepSeek Flash. Для запуска чата задайте `DEEPSEEK_API_KEY` в корневом `.env` и пересоздайте сервис `backend`. Для передачи требуется настроенный доступ менеджера. Русская диктовка доступна при подключённой GigaAM. [Команды и параметры](docs/running.md)

## Устройство

| Компонент | Ответственность |
| --- | --- |
| React, TypeScript, Vite | Витрина, сравнение лицензий, чат покупателя и кабинет менеджера. |
| FastAPI | Ходы диалога, проверка источников, сессии покупателя, очередь и сообщения менеджера. |
| PostgreSQL | Срез каталога, справка, история консультаций и обращений. |

[Архитектура](docs/architecture.md) · [API](docs/api.md) · [Дизайн-система](docs/design-system.md) · [Вся документация](docs/README.md)

## Ограничения

Подбор по описанию задачи проверяется для почтовых серверов и защиты рабочих станций. Цена и наличие относятся к дате среза. Окончательные условия покупатель подтверждает у поставщика. Подготовка КП, выставление счёта и оплата находятся за пределами прототипа. [Границы пилота](docs/limitations.md)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/mark.dark.png">
    <img src="docs/readme/mark.light.png" alt="" width="32" height="32">
  </picture>
  <br>
  <sub>Morrow · Трек «Клиентские сценарии» · 2026</sub>
</p>
