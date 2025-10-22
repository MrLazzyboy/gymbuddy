# Руководство по тестированию GymBuddy

## Обзор тестирования

GymBuddy использует многоуровневую систему тестирования для обеспечения качества и надежности кода.

## Типы тестов

### 1. Unit тесты

#### Shared пакет
```bash
# Запуск тестов
pnpm --filter shared test

# Тесты с покрытием
pnpm --filter shared test --coverage
```

#### Примеры тестов
- ✅ Парсинг сетов (`parseSet.test.ts`)
- ✅ Валидация данных
- ✅ Утилитарные функции

### 2. Integration тесты

#### API тесты
```bash
# Тестирование эндпоинтов
pnpm --filter server test

# Тестирование с базой данных
pnpm --filter server test:integration
```

#### Тестируемые компоненты
- ✅ Аутентификация через Telegram
- ✅ CRUD операции с тренировками
- ✅ Валидация входных данных
- ✅ Rate limiting

### 3. E2E тесты

#### Веб-приложение
```bash
# Запуск E2E тестов
pnpm --filter webapp test:e2e
```

#### Тестируемые сценарии
- ✅ Полный цикл создания тренировки
- ✅ Аутентификация пользователя
- ✅ Синхронизация данных
- ✅ Офлайн функциональность

## Настройка тестового окружения

### 1. Переменные окружения

#### Test .env
```bash
# Тестовая база данных
MONGODB_URI=mongodb://localhost:27017/gymbuddy_test

# Тестовый bot token
BOT_TOKEN=test_bot_token

# Тестовый JWT секрет
JWT_SECRET=test_jwt_secret_for_testing_only

# Тестовые URL
API_BASE_URL=http://localhost:8081
WEBAPP_URL=http://localhost:5174
```

### 2. Тестовая база данных

#### MongoDB
```bash
# Создание тестовой базы
mongosh gymbuddy_test

# Очистка после тестов
db.dropDatabase()
```

#### Docker
```bash
# Запуск тестовой MongoDB
docker run -d --name mongodb-test \
  -p 27018:27017 \
  mongo:6
```

### 3. Тестовые данные

#### Seed данные
```bash
# Заполнение тестовой базы
pnpm --filter server run seed:test
```

#### Фикстуры
- ✅ Тестовые пользователи
- ✅ Примеры тренировок
- ✅ Базовые упражнения

## Написание тестов

### 1. Unit тесты

#### Структура теста
```typescript
import { describe, expect, it } from 'vitest';
import { parseSet } from '../src/utils/parseSet.js';

describe('parseSet', () => {
  it('should parse simple weight and reps', () => {
    expect(parseSet('80x5')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });

  it('should handle invalid input', () => {
    expect(parseSet('invalid')).toEqual([]);
  });
});
```

#### Best practices
- ✅ Один тест = одна проверка
- ✅ Описательные названия тестов
- ✅ Использование AAA паттерна (Arrange, Act, Assert)
- ✅ Мокирование внешних зависимостей

### 2. Integration тесты

#### API тесты
```typescript
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';

describe('Auth API', () => {
  it('should validate Telegram init data', async () => {
    const response = await request(app)
      .post('/auth/telegram/validate')
      .send({ initData: 'valid_init_data' })
      .expect(200);

    expect(response.body).toHaveProperty('token');
    expect(response.body).toHaveProperty('user');
  });

  it('should reject invalid init data', async () => {
    await request(app)
      .post('/auth/telegram/validate')
      .send({ initData: 'invalid_init_data' })
      .expect(401);
  });
});
```

#### Database тесты
```typescript
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { connectMongo, disconnectMongo } from '../src/db.js';
import { UserModel } from '../src/models/User.js';

describe('User Model', () => {
  beforeEach(async () => {
    await connectMongo();
  });

  afterEach(async () => {
    await UserModel.deleteMany({});
    await disconnectMongo();
  });

  it('should create user with valid data', async () => {
    const user = await UserModel.create({
      telegramId: 123456789,
      firstName: 'Test',
      lastName: 'User',
    });

    expect(user.telegramId).toBe(123456789);
    expect(user.firstName).toBe('Test');
  });
});
```

### 3. E2E тесты

#### Playwright тесты
```typescript
import { test, expect } from '@playwright/test';

test('should create workout', async ({ page }) => {
  // Открыть приложение
  await page.goto('/workout');

  // Добавить упражнение
  await page.click('button:has-text("+ упражнение")');
  await page.fill('input[placeholder="Название упражнения"]', 'Жим лежа');
  await page.press('Enter');

  // Добавить сет
  await page.fill('input[placeholder="80x5@7, 80x5,5,4"]', '80x5@7');
  await page.click('button:has-text("Добавить")');

  // Проверить результат
  await expect(page.locator('text=80×5@7')).toBeVisible();
});
```

## Запуск тестов

### 1. Локальная разработка

#### Все тесты
```bash
# Запуск всех тестов
pnpm test

# Тесты с покрытием
pnpm test:coverage

# Тесты в watch режиме
pnpm test:watch
```

#### Конкретные пакеты
```bash
# Тесты shared пакета
pnpm --filter shared test

# Тесты server пакета
pnpm --filter server test

# Тесты webapp пакета
pnpm --filter webapp test
```

### 2. CI/CD

#### GitHub Actions
```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      mongodb:
        image: mongo:6
        ports:
          - 27017:27017
    
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm install -g pnpm
      - run: pnpm install
      - run: pnpm test
```

### 3. Тестирование производительности

#### Load тесты
```bash
# Установка Artillery
npm install -g artillery

# Запуск load тестов
artillery run load-test.yml
```

#### Load test конфигурация
```yaml
config:
  target: 'http://localhost:8080'
  phases:
    - duration: 60
      arrivalRate: 10

scenarios:
  - name: "API Load Test"
    requests:
      - get:
          url: "/health"
      - post:
          url: "/auth/telegram/validate"
          json:
            initData: "test_data"
```

## Отладка тестов

### 1. Логирование

#### Debug режим
```bash
# Запуск с debug логами
DEBUG=* pnpm test

# Конкретный модуль
DEBUG=gymbuddy:* pnpm test
```

#### Тестовые логи
```typescript
import { describe, expect, it } from 'vitest';

describe('Test with logging', () => {
  it('should log test execution', () => {
    console.log('Starting test...');
    
    const result = someFunction();
    
    console.log('Test result:', result);
    expect(result).toBeDefined();
  });
});
```

### 2. Отладка в IDE

#### VS Code
- ✅ Установка расширения Vitest
- ✅ Настройка breakpoints
- ✅ Интегрированный debugger

#### WebStorm
- ✅ Встроенная поддержка Vitest
- ✅ Debug конфигурации
- ✅ Coverage отчеты

## Метрики качества

### 1. Покрытие кода

#### Цели покрытия
- ✅ Unit тесты: 90%+
- ✅ Integration тесты: 80%+
- ✅ E2E тесты: 70%+

#### Отчеты покрытия
```bash
# Генерация отчета
pnpm test:coverage

# HTML отчет
open coverage/index.html
```

### 2. Качество кода

#### Линтинг
```bash
# Проверка кода
pnpm lint

# Автоисправление
pnpm lint:fix
```

#### Типизация
```bash
# Проверка типов
pnpm --filter server run build
pnpm --filter bot run build
pnpm --filter webapp run build
```

## Непрерывное тестирование

### 1. Pre-commit hooks

#### Husky
```bash
# Установка husky
pnpm add -D husky

# Настройка pre-commit
npx husky add .husky/pre-commit "pnpm lint && pnpm test"
```

### 2. Автоматическое тестирование

#### Watch режим
```bash
# Автоматический перезапуск тестов
pnpm test:watch
```

#### File watching
```bash
# Тесты при изменении файлов
pnpm test:watch --watch
```

## Troubleshooting

### 1. Частые проблемы

#### Тесты не запускаются
- ✅ Проверьте установку зависимостей
- ✅ Убедитесь, что MongoDB запущен
- ✅ Проверьте переменные окружения

#### Тесты падают
- ✅ Проверьте логи ошибок
- ✅ Убедитесь в корректности тестовых данных
- ✅ Проверьте подключение к базе данных

#### Медленные тесты
- ✅ Оптимизируйте тестовые данные
- ✅ Используйте параллельное выполнение
- ✅ Мокируйте внешние зависимости

### 2. Отладка

#### Подробные логи
```bash
# Verbose режим
pnpm test --verbose

# Debug режим
pnpm test --debug
```

#### Изоляция тестов
```bash
# Запуск конкретного теста
pnpm test --grep "should parse simple weight"

# Запуск тестов конкретного файла
pnpm test parseSet.test.ts
```
