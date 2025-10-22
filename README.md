# GymBuddy Monorepo

Минимально рабочий MVP дневника тренировок с Telegram Bot, Mini App и Backend API.

## Требования
- Node.js 18+
- pnpm 8+
- Docker (для MongoDB)

## Установка
```bash
pnpm install
```

## Запуск MongoDB
```bash
docker-compose up -d mongo
```

## Переменные окружения
Скопируйте файлы `env.example` в `.env` в корне и в каждом пакете, заполните значения:

### Server (.env)
```bash
PORT=8080
MONGODB_URI=mongodb://localhost:27017/gymbuddy
BOT_TOKEN=your_bot_token_here
JWT_SECRET=your_jwt_secret_here
```

### Bot (.env)
```bash
BOT_TOKEN=your_bot_token_here
API_BASE_URL=http://localhost:8080
WEBAPP_URL=http://localhost:5173
```

### Web App (.env)
```bash
VITE_API_BASE_URL=http://localhost:8080
VITE_TELEGRAM_BOT_NAME=your_bot_name
```

## Разработка
```bash
pnpm dev
```
Команда одновременно поднимает сервер, Telegram-бота и веб-приложение.

## Линтинг и тесты
```bash
pnpm lint
pnpm test
```

## Наполнение базы
```bash
pnpm seed
```

## Новые возможности

### Безопасность
- ✅ Rate limiting для защиты от злоупотреблений
- ✅ Настроенный CORS с конкретными доменами
- ✅ Отдельный JWT секрет для аутентификации
- ✅ Валидация входных данных

### Надежность
- ✅ Структурированное логирование запросов
- ✅ Обработка ошибок во всех компонентах
- ✅ Валидация дат и форматов данных

### Производительность
- ✅ Индексы базы данных для оптимизации запросов
- ✅ Ограничения размера запросов
- ✅ Trust proxy для корректной работы rate limiting

### Разработка
- ✅ Конфигурация Prettier для форматирования кода
- ✅ Примеры файлов окружения
- ✅ Улучшенная документация
