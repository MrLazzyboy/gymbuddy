# Руководство по разработке GymBuddy

## Обзор архитектуры

GymBuddy построен как монорепозиторий с использованием pnpm workspace и состоит из четырех основных пакетов:

- **server** - Express.js API сервер
- **bot** - Telegram бот на Grammy
- **webapp** - Vue.js веб-приложение
- **shared** - Общие типы и утилиты

## Структура проекта

```
gymbuddy/
├── packages/
│   ├── server/          # API сервер
│   │   ├── src/
│   │   │   ├── auth/     # Аутентификация
│   │   │   ├── middleware/ # Middleware
│   │   │   ├── models/   # Mongoose модели
│   │   │   ├── routes/   # API маршруты
│   │   │   └── lib/      # Утилиты
│   │   └── scripts/      # Скрипты
│   ├── bot/             # Telegram бот
│   │   └── src/
│   ├── webapp/          # Веб-приложение
│   │   ├── src/
│   │   │   ├── api/     # API клиент
│   │   │   ├── store/   # Pinia store
│   │   │   ├── views/   # Vue компоненты
│   │   │   └── telegram/ # Telegram интеграция
│   │   └── public/
│   └── shared/          # Общие типы
│       ├── src/
│       └── tests/
├── .eslintrc.cjs        # ESLint конфигурация
├── .prettierrc          # Prettier конфигурация
└── pnpm-workspace.yaml  # Workspace конфигурация
```

## Настройка окружения разработки

### 1. Требования

#### Системные требования
- Node.js 18+
- pnpm 8+
- MongoDB 6+
- Docker (опционально)

#### Рекомендуемые инструменты
- VS Code с расширениями:
  - TypeScript Importer
  - Vue Language Features
  - ESLint
  - Prettier
  - MongoDB for VS Code

### 2. Установка

#### Клонирование репозитория
```bash
git clone https://github.com/your-username/gymbuddy.git
cd gymbuddy
```

#### Установка зависимостей
```bash
# Установка pnpm
npm install -g pnpm

# Установка зависимостей
pnpm install
```

#### Настройка переменных окружения
```bash
# Копирование примеров
cp packages/server/env.example packages/server/.env
cp packages/bot/env.example packages/bot/.env
cp packages/webapp/env.example packages/webapp/.env

# Заполнение значений
# Отредактируйте .env файлы
```

### 3. Запуск MongoDB

#### Docker (рекомендуется)
```bash
docker-compose up -d mongo
```

#### Локальная установка
```bash
# macOS
brew install mongodb-community
brew services start mongodb-community

# Ubuntu
sudo apt-get install mongodb
sudo systemctl start mongodb
```

## Разработка

### 1. Запуск в режиме разработки

#### Все сервисы
```bash
# Запуск всех сервисов одновременно
pnpm dev
```

#### Отдельные сервисы
```bash
# Только сервер
pnpm --filter server dev

# Только бот
pnpm --filter bot dev

# Только веб-приложение
pnpm --filter webapp dev
```

### 2. Структура кода

#### TypeScript конфигурация
- ✅ Строгая типизация
- ✅ ES модули
- ✅ Современный синтаксис

#### Стиль кода
- ✅ Prettier для форматирования
- ✅ ESLint для проверки
- ✅ Единый стиль во всех пакетах

#### Именование
- ✅ camelCase для переменных и функций
- ✅ PascalCase для классов и компонентов
- ✅ kebab-case для файлов и директорий

### 3. API разработка

#### Структура маршрутов
```typescript
// packages/server/src/routes/workouts.ts
import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// GET /workouts
router.get('/', authenticate, async (req, res) => {
  // Логика получения тренировок
});

// POST /workouts
router.post('/', authenticate, async (req, res) => {
  // Логика создания тренировки
});

export default router;
```

#### Middleware
```typescript
// packages/server/src/middleware/auth.ts
export const authenticate = (req, res, next) => {
  // Проверка JWT токена
  // Добавление пользователя в req.auth
  next();
};
```

#### Модели
```typescript
// packages/server/src/models/Workout.ts
import { Schema, model } from 'mongoose';

const WorkoutSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ['draft', 'done'], default: 'draft' },
  items: { type: [WorkoutItemSchema], default: [] },
}, {
  timestamps: true,
});

export const WorkoutModel = model('Workout', WorkoutSchema);
```

### 4. Веб-приложение

#### Vue компоненты
```vue
<!-- packages/webapp/src/views/Workout.vue -->
<template>
  <div class="workout">
    <h2>Тренировка {{ date }}</h2>
    <!-- Компонент тренировки -->
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const date = computed(() => route.query.date as string);
</script>
```

#### Pinia store
```typescript
// packages/webapp/src/store/workouts.ts
import { defineStore } from 'pinia';

export const useWorkoutsStore = defineStore('workouts', {
  state: () => ({
    draft: null as WorkoutDraft | null,
    history: [] as Workout[],
  }),
  
  actions: {
    async addExercise(name: string) {
      // Логика добавления упражнения
    },
  },
});
```

### 5. Telegram бот

#### Команды
```typescript
// packages/bot/src/bot.ts
bot.command('start', async (ctx) => {
  const keyboard = new InlineKeyboard()
    .webApp('Открыть GymBuddy', BOT_ENV.webAppUrl);
  
  await ctx.reply('Добро пожаловать в GymBuddy!', {
    reply_markup: keyboard,
  });
});
```

#### Обработка сообщений
```typescript
bot.on('message:text', async (ctx) => {
  try {
    const parsed = parseExerciseInput(ctx.message.text);
    // Обработка парсинга
  } catch (error) {
    console.error('Error processing message:', error);
    await ctx.reply('Произошла ошибка. Попробуйте еще раз.');
  }
});
```

## Тестирование

### 1. Unit тесты

#### Запуск тестов
```bash
# Все тесты
pnpm test

# Конкретный пакет
pnpm --filter shared test
```

#### Написание тестов
```typescript
// packages/shared/tests/parseSet.test.ts
import { describe, expect, it } from 'vitest';
import { parseSet } from '../src/utils/parseSet.js';

describe('parseSet', () => {
  it('should parse simple weight and reps', () => {
    expect(parseSet('80x5')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });
});
```

### 2. Integration тесты

#### API тесты
```typescript
import request from 'supertest';
import app from '../src/index.js';

describe('Workouts API', () => {
  it('should create workout', async () => {
    const response = await request(app)
      .post('/workouts')
      .set('Authorization', 'Bearer valid_token')
      .send({ date: '2024-01-01', items: [] })
      .expect(201);

    expect(response.body).toHaveProperty('id');
  });
});
```

## Отладка

### 1. Логирование

#### Сервер
```typescript
// Структурированное логирование
console.log(`[${timestamp}] ${method} ${url} - ${status} - ${duration}ms`);
```

#### Бот
```typescript
// Логирование ошибок
console.error('Error processing message:', error);
```

### 2. Инструменты отладки

#### VS Code
- ✅ Breakpoints в TypeScript
- ✅ Debug конфигурации
- ✅ Интегрированный терминал

#### Chrome DevTools
- ✅ Отладка веб-приложения
- ✅ Профилирование производительности
- ✅ Анализ сети

### 3. Отладка базы данных

#### MongoDB Compass
- ✅ Визуальный интерфейс
- ✅ Запросы и агрегации
- ✅ Мониторинг производительности

#### Командная строка
```bash
# Подключение к MongoDB
mongosh gymbuddy

# Просмотр коллекций
show collections

# Запросы
db.workouts.find({ userId: ObjectId("...") })
```

## Производительность

### 1. Оптимизация запросов

#### Индексы
```typescript
// Создание индексов
WorkoutSchema.index({ userId: 1, date: 1 }, { unique: true });
WorkoutSchema.index({ userId: 1, createdAt: -1 });
```

#### Агрегации
```typescript
// Эффективные запросы
const workouts = await WorkoutModel.aggregate([
  { $match: { userId: ObjectId(userId) } },
  { $sort: { date: -1 } },
  { $limit: 30 },
]);
```

### 2. Кэширование

#### Redis (опционально)
```typescript
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

// Кэширование результатов
const cached = await redis.get(`workouts:${userId}`);
if (cached) {
  return JSON.parse(cached);
}
```

### 3. Мониторинг

#### Метрики
- ✅ Время ответа API
- ✅ Использование памяти
- ✅ Количество запросов

#### Алерты
- ✅ Превышение лимитов
- ✅ Ошибки аутентификации
- ✅ Медленные запросы

## Развертывание

### 1. Локальная сборка

#### Сборка пакетов
```bash
# Сборка всех пакетов
pnpm build

# Конкретный пакет
pnpm --filter server build
```

#### Проверка сборки
```bash
# Проверка типов
pnpm --filter server run build
pnpm --filter bot run build
pnpm --filter webapp run build
```

### 2. Docker

#### Dockerfile для сервера
```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

EXPOSE 8080
CMD ["node", "dist/index.js"]
```

#### Docker Compose
```yaml
version: '3.8'
services:
  server:
    build: ./packages/server
    ports:
      - "8080:8080"
    environment:
      - MONGODB_URI=mongodb://mongo:27017/gymbuddy
    depends_on:
      - mongo
  
  bot:
    build: ./packages/bot
    environment:
      - API_BASE_URL=http://server:8080
    depends_on:
      - server
  
  mongo:
    image: mongo:6
    ports:
      - "27017:27017"
```

## Лучшие практики

### 1. Код

#### Читаемость
- ✅ Понятные названия переменных
- ✅ Комментарии для сложной логики
- ✅ Разделение ответственности

#### Переиспользование
- ✅ Общие утилиты в shared пакете
- ✅ Переиспользуемые компоненты
- ✅ Типизированные интерфейсы

### 2. Git

#### Коммиты
- ✅ Описательные сообщения
- ✅ Атомарные изменения
- ✅ Следование conventional commits

#### Ветки
- ✅ feature/ для новых функций
- ✅ fix/ для исправлений
- ✅ hotfix/ для критических исправлений

### 3. Документация

#### Код
- ✅ JSDoc для функций
- ✅ README для каждого пакета
- ✅ Примеры использования

#### API
- ✅ OpenAPI спецификация
- ✅ Примеры запросов
- ✅ Описание ошибок

## Troubleshooting

### 1. Частые проблемы

#### Зависимости
```bash
# Очистка node_modules
rm -rf node_modules
pnpm install

# Обновление зависимостей
pnpm update
```

#### Типы
```bash
# Пересборка типов
pnpm --filter shared run build
pnpm --filter server run build
```

#### База данных
```bash
# Перезапуск MongoDB
docker-compose restart mongo

# Очистка тестовой базы
mongosh gymbuddy_test --eval "db.dropDatabase()"
```

### 2. Отладка

#### Логи
```bash
# Подробные логи
DEBUG=* pnpm dev

# Логи конкретного модуля
DEBUG=gymbuddy:* pnpm dev
```

#### Профилирование
```bash
# Профилирование Node.js
node --prof dist/index.js

# Анализ профиля
node --prof-process isolate-*.log
```
