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
Скопируйте `.env.example` в `.env` в корне и в каждом пакете, заполните значения.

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
