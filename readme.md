# Сервис тарифов Wildberries

Сервис для регулярного получения тарифов на короба Wildberries и синхронизации их с Google Sheets.

## Функциональность

1. **Сбор данных**: Ежечасное получение тарифов коробов через WB API.
2. **Хранение**: Сохранение истории тарифов в PostgreSQL. Данные за текущий день обновляются (Upsert).
3. **Экспорт**: Регулярная выгрузка актуальных тарифов в Google Sheets.
4. **Сортировка**: Данные в таблицах сортируются по коэффициенту (от меньшего к большему).

## Требования

- Docker и Docker Compose
- Node.js (для локальной разработки)
- Аккаунт Google (для создания таблиц и Apps Script)
- Токен WB API

## Настройка

### 1. Google Apps Script (Вместо Service Account)

Для работы с Google Sheets без использования Service Account мы используем Apps Script Web App.

1. Создайте новую Google таблицу (или используйте существующую).
2. Перейдите в **Расширения (Extensions)** -> **Apps Script**.
3. Скопируйте код из файла `google-apps-script/Code.gs` в редактор.
4. Нажмите **Начать развертывание (Deploy)** -> **Новое развертывание (New deployment)**.
5. Выберите тип: **Веб-приложение (Web app)**.
6. Заполните поля:
   - **Description**: WB Tariffs API
   - **Execute as**: Me (ваша почта)
   - **Who has access**: Anyone (Все)
7. Нажмите **Deploy** и скопируйте **Web App URL**.
8. Этот URL нужно будет указать в `.env` файле.

### 2. Конфигурация окружения

1. Скопируйте файл `.env.template` в `.env`:
   ```bash
   cp .env.template .env
   ```
2. Заполните переменные в `.env`:
   - `WB_API_TOKEN`: Ваш токен Wildberries API (получить в ЛК: Настройки → Доступ к API).
   - `GOOGLE_APPS_SCRIPT_URL`: URL веб-приложения, полученный на предыдущем шаге.
   - `GOOGLE_SPREADSHEET_IDS`: ID вашей Google таблицы (из URL: `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`). Можно указать несколько через запятую.

## Запуск

Запуск всего приложения в контейнерах:

```bash
docker compose up --build
```

Команда выполнит:
1. Запуск PostgreSQL.
2. Сборку приложения.
3. Запуск миграций БД.
4. Запуск сидов (добавление тестового spreadsheet_id).
5. Запуск приложения с планировщиком задач.

## Проверка работы

1. **Логи**: В логах контейнера `app` вы увидите сообщения о запуске задач:
   - `Running fetch tariffs job...`
   - `Running update sheets job...`

2. **База данных**:
   Можно подключиться к БД и проверить наличие данных:
   ```sql
   SELECT * FROM tariff_snapshots;
   SELECT * FROM warehouse_tariffs;
   ```

3. **Google Sheets**:
   В вашей таблице должен появиться (или обновиться) лист `stocks_coefs` с актуальными тарифами.

   **Важно**: Чтобы сервис обновлял вашу таблицу, её ID должен быть в базе данных.
   Вы можете добавить ID своей таблицы вручную через SQL или добавить его в seed файл `src/postgres/seeds/spreadsheets.js` перед запуском.

## Структура проекта

- `src/app.ts` - Точка входа, инициализация и запуск планировщика.
- `src/services/`
  - `wb-api.service.ts` - Работа с API Wildberries.
  - `database.service.ts` - Работа с PostgreSQL (сохранение снимков, получение тарифов).
  - `google-sheets.service.ts` - Обновление Google Sheets через Apps Script.
  - `scheduler.service.ts` - Настройка Cron задач.
- `src/postgres/` - Миграции и сиды Knex.js.
- `google-apps-script/` - Код для Google Apps Script.
