# API Documentation

## Обзор

GymBuddy API предоставляет RESTful интерфейс для управления тренировками, упражнениями и пользователями. API использует JWT токены для аутентификации и возвращает данные в формате JSON.

## Базовый URL

```
http://localhost:8080  # Разработка
https://api.gymbuddy.com  # Продакшен
```

## Аутентификация

### Получение токена

```http
POST /auth/telegram/validate
Content-Type: application/json

{
  "initData": "telegram_init_data_string"
}
```

**Ответ:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "telegramId": 123456789,
    "firstName": "John",
    "lastName": "Doe",
    "username": "johndoe"
  }
}
```

### Использование токена

```http
Authorization: Bearer jwt_token_here
```

## Endpoints

### Health Check

#### GET /health

Проверка состояния сервера.

**Ответ:**
```json
{
  "status": "ok"
}
```

### Пользователи

#### GET /me

Получение информации о текущем пользователе.

**Заголовки:**
- `Authorization: Bearer <token>`

**Ответ:**
```json
{
  "id": "user_id",
  "telegramId": 123456789,
  "firstName": "John",
  "lastName": "Doe",
  "username": "johndoe",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Упражнения

#### GET /exercises

Получение списка упражнений.

**Заголовки:**
- `Authorization: Bearer <token>`

**Параметры запроса:**
- `mine` (string, optional) - "1" для получения только пользовательских упражнений
- `query` (string, optional) - поиск по названию

**Ответ:**
```json
[
  {
    "id": "exercise_id",
    "name": "Back Squat",
    "bodyPart": "legs",
    "type": "compound",
    "isPublic": true,
    "aliases": ["присед", "приседания"],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### POST /exercises

Создание нового упражнения.

**Заголовки:**
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Тело запроса:**
```json
{
  "name": "Custom Exercise",
  "bodyPart": "chest",
  "type": "accessory",
  "aliases": ["кастомное упражнение"]
}
```

**Ответ:**
```json
{
  "id": "exercise_id",
  "name": "Custom Exercise",
  "bodyPart": "chest",
  "type": "accessory",
  "isPublic": false,
  "aliases": ["кастомное упражнение"],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### Тренировки

#### GET /workouts

Получение списка тренировок.

**Заголовки:**
- `Authorization: Bearer <token>`

**Параметры запроса:**
- `from` (string, optional) - дата начала (YYYY-MM-DD)
- `to` (string, optional) - дата окончания (YYYY-MM-DD)

**Ответ:**
```json
[
  {
    "id": "workout_id",
    "userId": "user_id",
    "date": "2024-01-01",
    "status": "done",
    "items": [
      {
        "exerciseId": "exercise_id",
        "exerciseName": "Back Squat",
        "notes": "Отличная тренировка",
        "sets": [
          {
            "weight": 80,
            "reps": 5,
            "repsMax": 8,
            "rpe": 7,
            "warmup": false,
            "isBodyweight": false,
            "note": "Хорошо"
          }
        ],
        "volume": 400,
        "estimated1RM": 93.3
      }
    ],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

#### POST /workouts

Создание или обновление тренировки.

**Заголовки:**
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Тело запроса:**
```json
{
  "id": "workout_id", // optional для обновления
  "date": "2024-01-01",
  "status": "draft",
  "items": [
    {
      "exerciseId": "exercise_id",
      "exerciseName": "Back Squat",
      "notes": "Отличная тренировка",
      "sets": [
        {
          "weight": 80,
          "reps": 5,
          "repsMax": 8,
          "rpe": 7,
          "warmup": false,
          "isBodyweight": false,
          "note": "Хорошо"
        }
      ]
    }
  ]
}
```

**Ответ:**
```json
{
  "id": "workout_id",
  "userId": "user_id",
  "date": "2024-01-01",
  "status": "draft",
  "items": [
    {
      "exerciseId": "exercise_id",
      "exerciseName": "Back Squat",
      "notes": "Отличная тренировка",
      "sets": [
        {
          "weight": 80,
          "reps": 5,
          "repsMax": 8,
          "rpe": 7,
          "warmup": false,
          "isBodyweight": false,
          "note": "Хорошо"
        }
      ],
      "volume": 400,
      "estimated1RM": 93.3
    }
  ],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

#### PATCH /workouts/{id}/sets

Изменение сетов в тренировке.

**Заголовки:**
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

**Тело запроса:**
```json
{
  "operations": [
    {
      "type": "add",
      "exerciseId": "exercise_id",
      "exerciseName": "Back Squat",
      "set": {
        "weight": 80,
        "reps": 5,
        "rpe": 7,
        "warmup": false,
        "isBodyweight": false
      }
    },
    {
      "type": "update",
      "exerciseId": "exercise_id",
      "setIndex": 0,
      "set": {
        "weight": 85,
        "reps": 5,
        "rpe": 8,
        "warmup": false,
        "isBodyweight": false
      }
    },
    {
      "type": "remove",
      "exerciseId": "exercise_id",
      "setIndex": 1
    }
  ]
}
```

**Ответ:**
```json
{
  "id": "workout_id",
  "userId": "user_id",
  "date": "2024-01-01",
  "status": "draft",
  "items": [
    {
      "exerciseId": "exercise_id",
      "exerciseName": "Back Squat",
      "notes": "Отличная тренировка",
      "sets": [
        {
          "weight": 85,
          "reps": 5,
          "repsMax": 8,
          "rpe": 8,
          "warmup": false,
          "isBodyweight": false,
          "note": "Хорошо"
        }
      ],
      "volume": 425,
      "estimated1RM": 98.3
    }
  ],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

## Типы данных

### User

```typescript
interface User {
  id: string;
  telegramId: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Exercise

```typescript
interface Exercise {
  id: string;
  name: string;
  bodyPart: BodyPart;
  type: ExerciseType;
  userId?: string;
  isPublic: boolean;
  aliases?: string[];
  createdAt: string;
  updatedAt: string;
}

enum BodyPart {
  Chest = 'chest',
  Back = 'back',
  Legs = 'legs',
  Shoulders = 'shoulders',
  Arms = 'arms',
  Core = 'core',
  FullBody = 'full_body',
}

enum ExerciseType {
  Compound = 'compound',
  Accessory = 'accessory',
  Isolation = 'isolation',
  Cardio = 'cardio',
  Mobility = 'mobility',
}
```

### Workout

```typescript
interface Workout {
  id: string;
  userId: string;
  date: string; // ISO date (YYYY-MM-DD)
  status: 'draft' | 'done';
  items: WorkoutItem[];
  createdAt: string;
  updatedAt: string;
}

interface WorkoutItem {
  exerciseId: string;
  exerciseName: string;
  notes?: string;
  sets: SetEntry[];
  templateId?: string;
  volume?: number;
  estimated1RM?: number;
}

interface SetEntry {
  weight: number | null;
  reps: number;
  repsMax?: number;
  rpe?: number | null;
  warmup?: boolean;
  isBodyweight?: boolean;
  note?: string;
}
```

## Коды ошибок

### HTTP статус коды

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

### Формат ошибок

```json
{
  "error": "Описание ошибки",
  "details": "Дополнительные детали (только в development)"
}
```

### Примеры ошибок

#### 400 Bad Request
```json
{
  "error": "Invalid payload",
  "details": {
    "date": ["Дата должна быть в формате YYYY-MM-DD"],
    "items": ["Обязательное поле"]
  }
}
```

#### 401 Unauthorized
```json
{
  "error": "Unauthorized"
}
```

#### 429 Too Many Requests
```json
{
  "error": "Слишком много запросов, попробуйте позже"
}
```

## Rate Limiting

### Лимиты

- **Общий лимит**: 100 запросов за 15 минут
- **Аутентификация**: 5 попыток за 15 минут
- **Тренировки**: 10 тренировок в минуту

### Заголовки ответа

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## Примеры использования

### JavaScript/TypeScript

```typescript
// Получение токена
const authResponse = await fetch('/auth/telegram/validate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    initData: 'telegram_init_data_string',
  }),
});

const { token } = await authResponse.json();

// Получение тренировок
const workoutsResponse = await fetch('/workouts', {
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});

const workouts = await workoutsResponse.json();

// Создание тренировки
const newWorkout = await fetch('/workouts', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    date: '2024-01-01',
    status: 'draft',
    items: [
      {
        exerciseId: 'exercise_id',
        exerciseName: 'Back Squat',
        sets: [
          {
            weight: 80,
            reps: 5,
            rpe: 7,
            warmup: false,
            isBodyweight: false,
          },
        ],
      },
    ],
  }),
});
```

### cURL

```bash
# Получение токена
curl -X POST http://localhost:8080/auth/telegram/validate \
  -H "Content-Type: application/json" \
  -d '{"initData": "telegram_init_data_string"}'

# Получение тренировок
curl -X GET http://localhost:8080/workouts \
  -H "Authorization: Bearer jwt_token_here"

# Создание тренировки
curl -X POST http://localhost:8080/workouts \
  -H "Authorization: Bearer jwt_token_here" \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-01-01",
    "status": "draft",
    "items": [
      {
        "exerciseId": "exercise_id",
        "exerciseName": "Back Squat",
        "sets": [
          {
            "weight": 80,
            "reps": 5,
            "rpe": 7,
            "warmup": false,
            "isBodyweight": false
          }
        ]
      }
    ]
  }'
```

## Webhooks

### Telegram Webhook

Для получения обновлений от Telegram бота можно настроить webhook:

```http
POST /webhook/telegram
Content-Type: application/json

{
  "update_id": 123456789,
  "message": {
    "message_id": 1,
    "from": {
      "id": 123456789,
      "first_name": "John",
      "last_name": "Doe",
      "username": "johndoe"
    },
    "chat": {
      "id": 123456789,
      "type": "private"
    },
    "date": 1640995200,
    "text": "жим 80x5@7"
  }
}
```

## SDK и библиотеки

### JavaScript/TypeScript

```typescript
import { GymBuddyAPI } from 'gymbuddy-sdk';

const api = new GymBuddyAPI({
  baseURL: 'http://localhost:8080',
  token: 'jwt_token_here',
});

// Получение тренировок
const workouts = await api.workouts.list();

// Создание тренировки
const workout = await api.workouts.create({
  date: '2024-01-01',
  status: 'draft',
  items: [
    {
      exerciseId: 'exercise_id',
      exerciseName: 'Back Squat',
      sets: [
        {
          weight: 80,
          reps: 5,
          rpe: 7,
          warmup: false,
          isBodyweight: false,
        },
      ],
    },
  ],
});
```

### Python

```python
import requests

class GymBuddyAPI:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.headers = {
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json',
        }
    
    def get_workouts(self):
        response = requests.get(
            f'{self.base_url}/workouts',
            headers=self.headers,
        )
        return response.json()
    
    def create_workout(self, workout_data):
        response = requests.post(
            f'{self.base_url}/workouts',
            headers=self.headers,
            json=workout_data,
        )
        return response.json()

# Использование
api = GymBuddyAPI('http://localhost:8080', 'jwt_token_here')
workouts = api.get_workouts()
```

## Changelog

### v0.1.0
- Первоначальная версия API
- Базовые CRUD операции для тренировок и упражнений
- JWT аутентификация
- Rate limiting
- Валидация данных

### v0.2.0 (планируется)
- Шаблоны тренировок
- Прогрессия и рекомендации
- Экспорт данных
- Улучшенная аналитика

## Поддержка

Для получения помощи с API:

- **GitHub Issues** - сообщения об ошибках
- **GitHub Discussions** - общие вопросы
- **Email** - api-support@gymbuddy.com
- **Telegram** - @gymbuddy_support