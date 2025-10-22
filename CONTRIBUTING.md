# Руководство по контрибьюции в GymBuddy

## Как внести вклад

Мы приветствуем вклад в развитие GymBuddy! Пожалуйста, следуйте этим рекомендациям для обеспечения качества и согласованности кода.

## Процесс контрибьюции

### 1. Подготовка

#### Форк репозитория
```bash
# Форк репозитория на GitHub
# Клонирование вашего форка
git clone https://github.com/your-username/gymbuddy.git
cd gymbuddy

# Добавление upstream
git remote add upstream https://github.com/original-owner/gymbuddy.git
```

#### Настройка окружения
```bash
# Установка зависимостей
pnpm install

# Настройка переменных окружения
cp packages/server/env.example packages/server/.env
cp packages/bot/env.example packages/bot/.env
cp packages/webapp/env.example packages/webapp/.env

# Запуск MongoDB
docker-compose up -d mongo
```

### 2. Создание ветки

#### Именование веток
```bash
# Новые функции
git checkout -b feature/add-workout-templates

# Исправления багов
git checkout -b fix/rate-limiting-issue

# Документация
git checkout -b docs/update-readme

# Рефакторинг
git checkout -b refactor/workout-store
```

#### Синхронизация с main
```bash
# Получение последних изменений
git fetch upstream
git checkout main
git merge upstream/main

# Обновление вашей ветки
git checkout your-branch
git rebase main
```

### 3. Разработка

#### Следование стандартам
- ✅ Используйте TypeScript для типизации
- ✅ Следуйте ESLint правилам
- ✅ Форматируйте код с Prettier
- ✅ Пишите тесты для новой функциональности

#### Структура коммитов
```bash
# Используйте conventional commits
git commit -m "feat: add workout templates"
git commit -m "fix: resolve rate limiting issue"
git commit -m "docs: update API documentation"
git commit -m "test: add unit tests for parseSet"
```

#### Типы коммитов
- `feat:` - новая функциональность
- `fix:` - исправление бага
- `docs:` - изменения в документации
- `style:` - форматирование кода
- `refactor:` - рефакторинг кода
- `test:` - добавление тестов
- `chore:` - обновление зависимостей

### 4. Тестирование

#### Запуск тестов
```bash
# Все тесты
pnpm test

# Конкретный пакет
pnpm --filter shared test
pnpm --filter server test
pnpm --filter webapp test
```

#### Проверка качества кода
```bash
# Линтинг
pnpm lint

# Форматирование
pnpm format

# Проверка типов
pnpm --filter server run build
pnpm --filter bot run build
pnpm --filter webapp run build
```

### 5. Создание Pull Request

#### Описание PR
```markdown
## Описание
Краткое описание изменений

## Тип изменений
- [ ] Исправление бага
- [ ] Новая функциональность
- [ ] Изменение документации
- [ ] Рефакторинг
- [ ] Тесты

## Чеклист
- [ ] Код следует стандартам проекта
- [ ] Добавлены тесты для новой функциональности
- [ ] Обновлена документация
- [ ] Все тесты проходят
- [ ] Код проверен линтером

## Связанные issues
Closes #123
```

#### Обязательные проверки
- ✅ Все тесты проходят
- ✅ Код проверен линтером
- ✅ Документация обновлена
- ✅ PR соответствует стандартам

## Стандарты кода

### 1. TypeScript

#### Типизация
```typescript
// Используйте строгую типизацию
interface WorkoutItem {
  exerciseId: string;
  exerciseName: string;
  sets: SetEntry[];
}

// Избегайте any
const data: unknown = await fetchData();
const typedData = data as WorkoutItem;
```

#### Импорты
```typescript
// Используйте ES модули
import { WorkoutModel } from '../models/Workout.js';
import type { WorkoutItem } from 'shared/types.js';

// Группируйте импорты
import { Router } from 'express';
import { z } from 'zod';

import { authenticate } from '../middleware/auth.js';
import { WorkoutModel } from '../models/Workout.js';
```

### 2. Vue.js

#### Компоненты
```vue
<template>
  <div class="workout-item">
    <h3>{{ item.exerciseName }}</h3>
    <p>{{ item.notes }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { WorkoutItem } from 'shared/types.js';

interface Props {
  item: WorkoutItem;
}

const props = defineProps<Props>();

const summary = computed(() => {
  return props.item.sets
    .map(set => `${set.weight}x${set.reps}`)
    .join(', ');
});
</script>
```

#### Store
```typescript
import { defineStore } from 'pinia';

export const useWorkoutsStore = defineStore('workouts', {
  state: () => ({
    draft: null as WorkoutDraft | null,
    history: [] as Workout[],
  }),
  
  getters: {
    hasDraft: (state) => Boolean(state.draft && state.draft.items.length > 0),
  },
  
  actions: {
    async addExercise(name: string) {
      // Логика добавления упражнения
    },
  },
});
```

### 3. Express.js

#### Маршруты
```typescript
import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';

const router = Router();

const workoutSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  items: z.array(z.object({
    exerciseId: z.string(),
    exerciseName: z.string(),
    sets: z.array(z.object({
      weight: z.number().nullable(),
      reps: z.number(),
    })),
  })),
});

router.post('/', authenticate, async (req, res) => {
  const parsed = workoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ 
      error: 'Invalid payload',
      details: parsed.error.flatten().fieldErrors 
    });
  }
  
  // Логика создания тренировки
});
```

#### Middleware
```typescript
import type { Request, Response, NextFunction } from 'express';

export const validateWorkout = (req: Request, res: Response, next: NextFunction) => {
  const { date, items } = req.body;
  
  if (!date || !items) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  next();
};
```

### 4. Тестирование

#### Unit тесты
```typescript
import { describe, expect, it } from 'vitest';
import { parseSet } from '../src/utils/parseSet.js';

describe('parseSet', () => {
  it('should parse simple weight and reps', () => {
    const result = parseSet('80x5');
    
    expect(result).toEqual([
      { 
        weight: 80, 
        reps: 5, 
        repsMax: undefined, 
        rpe: null, 
        warmup: false, 
        isBodyweight: false 
      },
    ]);
  });
  
  it('should handle invalid input', () => {
    const result = parseSet('invalid');
    
    expect(result).toEqual([]);
  });
});
```

#### Integration тесты
```typescript
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';
import { connectMongo, disconnectMongo } from '../src/db.js';

describe('Workouts API', () => {
  beforeEach(async () => {
    await connectMongo();
  });
  
  afterEach(async () => {
    await disconnectMongo();
  });
  
  it('should create workout', async () => {
    const response = await request(app)
      .post('/workouts')
      .set('Authorization', 'Bearer valid_token')
      .send({
        date: '2024-01-01',
        items: [{
          exerciseId: 'test-exercise',
          exerciseName: 'Test Exercise',
          sets: [{ weight: 80, reps: 5 }],
        }],
      })
      .expect(201);
    
    expect(response.body).toHaveProperty('id');
    expect(response.body.date).toBe('2024-01-01');
  });
});
```

## Документация

### 1. Код

#### JSDoc
```typescript
/**
 * Парсит строку с информацией о сете
 * @param input - Строка в формате "80x5@7" или "bw x 12"
 * @returns Массив объектов SetEntry
 * @example
 * parseSet('80x5@7') // [{ weight: 80, reps: 5, rpe: 7, ... }]
 */
export const parseSet = (input: string): SetEntry[] => {
  // Реализация
};
```

#### Комментарии
```typescript
// Сложная логика требует объяснения
const calculateVolume = (sets: SetEntry[]) => {
  // Игнорируем разминочные сеты для расчета объема
  const workingSets = sets.filter(set => !set.warmup);
  
  return workingSets.reduce((acc, set) => {
    if (set.weight && set.weight > 0 && set.reps > 0) {
      return acc + set.weight * set.reps;
    }
    return acc;
  }, 0);
};
```

### 2. README

#### Структура
```markdown
# Название пакета

Краткое описание функциональности

## Установка
```bash
pnpm install
```

## Использование
```typescript
import { parseSet } from 'shared/utils/parseSet.js';

const sets = parseSet('80x5@7');
```

## API
### parseSet(input: string): SetEntry[]
Парсит строку с информацией о сете

## Примеры
- `80x5` - 80кг на 5 повторений
- `80x5@7` - 80кг на 5 повторений с RPE 7
- `bw x 12` - с весом тела на 12 повторений
```

## Code Review

### 1. Что проверять

#### Функциональность
- ✅ Код работает как ожидается
- ✅ Обрабатывает edge cases
- ✅ Имеет соответствующую обработку ошибок

#### Качество кода
- ✅ Следует стандартам проекта
- ✅ Легко читается и понимается
- ✅ Не содержит дублирования

#### Тестирование
- ✅ Покрыт тестами
- ✅ Тесты проходят
- ✅ Тесты проверяют правильную функциональность

#### Безопасность
- ✅ Нет уязвимостей
- ✅ Валидирует входные данные
- ✅ Использует безопасные практики

### 2. Процесс ревью

#### Комментарии
```typescript
// ❌ Плохо
// Это не работает

// ✅ Хорошо
// Этот код может вызвать ошибку, если weight равен null
// Рекомендую добавить проверку: if (weight && weight > 0)
```

#### Предложения
```typescript
// ❌ Плохо
const result = data.map(item => item.value);

// ✅ Хорошо
const result = data
  .filter(item => item.value !== null)
  .map(item => item.value);
```

## Сообщество

### 1. Общение

#### Каналы
- GitHub Issues - для багов и предложений
- GitHub Discussions - для общих вопросов
- Pull Requests - для обсуждения изменений

#### Этикет
- ✅ Будьте вежливы и уважительны
- ✅ Конструктивная критика
- ✅ Помогайте новичкам
- ✅ Следуйте code of conduct

### 2. Поддержка

#### Помощь новичкам
- ✅ Отвечайте на вопросы
- ✅ Предлагайте улучшения
- ✅ Делитесь опытом

#### Менторство
- ✅ Помогайте с code review
- ✅ Объясняйте сложные концепции
- ✅ Предлагайте альтернативные решения

## Лицензия

Проект использует MIT лицензию. Внося вклад, вы соглашаетесь с тем, что ваш код будет использоваться под этой лицензией.

## Благодарности

Спасибо всем контрибьюторам за их вклад в развитие GymBuddy!

### Как стать контрибьютором
1. Форкните репозиторий
2. Создайте ветку для ваших изменений
3. Внесите изменения
4. Напишите тесты
5. Создайте Pull Request
6. Дождитесь code review
7. Получите одобрение и merge

### Признание
Все контрибьюторы будут упомянуты в README и release notes.
