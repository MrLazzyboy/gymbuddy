# Инструкции по развертыванию GymBuddy

## Подготовка к продакшену

### 1. Настройка переменных окружения

#### Server (.env)
```bash
NODE_ENV=production
PORT=8080
MONGODB_URI=mongodb://your-mongo-host:27017/gymbuddy
BOT_TOKEN=your_production_bot_token
JWT_SECRET=your_very_secure_jwt_secret_min_32_chars
```

#### Bot (.env)
```bash
NODE_ENV=production
BOT_TOKEN=your_production_bot_token
API_BASE_URL=https://your-api-domain.com
WEBAPP_URL=https://your-webapp-domain.com
```

#### Web App (.env)
```bash
VITE_API_BASE_URL=https://your-api-domain.com
VITE_TELEGRAM_BOT_NAME=your_bot_name
```

### 2. Настройка CORS

В файле `packages/server/src/index.ts` обновите домены:

```typescript
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-webapp-domain.com'] // Замените на ваш домен
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
```

### 3. Настройка MongoDB

#### Локальная установка
```bash
# Установка MongoDB
brew install mongodb-community

# Запуск MongoDB
brew services start mongodb-community
```

#### Docker
```bash
# Запуск MongoDB в Docker
docker run -d --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=password \
  mongo:6
```

#### MongoDB Atlas (рекомендуется для продакшена)
1. Создайте кластер в MongoDB Atlas
2. Получите connection string
3. Обновите `MONGODB_URI` в .env файле

### 4. Создание Telegram бота

1. Найдите @BotFather в Telegram
2. Создайте нового бота командой `/newbot`
3. Получите токен и добавьте в переменные окружения
4. Настройте Web App командой `/newapp`

### 5. Сборка и запуск

#### Сборка
```bash
# Установка зависимостей
pnpm install

# Сборка всех пакетов
pnpm --filter server build
pnpm --filter bot build
pnpm --filter webapp build
```

#### Запуск в продакшене

##### Используя PM2
```bash
# Установка PM2
npm install -g pm2

# Запуск сервера
pm2 start packages/server/dist/index.js --name "gymbuddy-server"

# Запуск бота
pm2 start packages/bot/dist/bot.js --name "gymbuddy-bot"

# Запуск веб-приложения (если нужно)
pm2 start "pnpm --filter webapp preview" --name "gymbuddy-webapp"
```

##### Используя Docker
```bash
# Сборка образов
docker build -t gymbuddy-server ./packages/server
docker build -t gymbuddy-bot ./packages/bot
docker build -t gymbuddy-webapp ./packages/webapp

# Запуск контейнеров
docker run -d --name gymbuddy-server gymbuddy-server
docker run -d --name gymbuddy-bot gymbuddy-bot
docker run -d --name gymbuddy-webapp gymbuddy-webapp
```

### 6. Мониторинг

#### Логи
```bash
# Просмотр логов PM2
pm2 logs

# Просмотр логов конкретного процесса
pm2 logs gymbuddy-server
```

#### Мониторинг производительности
- Используйте MongoDB Compass для мониторинга базы данных
- Настройте алерты для критических ошибок
- Мониторьте использование памяти и CPU

### 7. Безопасность

#### SSL/TLS
- Используйте HTTPS для всех доменов
- Настройте SSL сертификаты (Let's Encrypt)

#### Firewall
```bash
# Открыть только необходимые порты
ufw allow 22    # SSH
ufw allow 80    # HTTP
ufw allow 443   # HTTPS
ufw enable
```

#### Backup
```bash
# Backup MongoDB
mongodump --uri="mongodb://localhost:27017/gymbuddy" --out=./backup

# Восстановление
mongorestore --uri="mongodb://localhost:27017/gymbuddy" ./backup/gymbuddy
```

### 8. Обновление

```bash
# Остановка сервисов
pm2 stop gymbuddy-server gymbuddy-bot

# Обновление кода
git pull origin main

# Пересборка
pnpm install
pnpm --filter server build
pnpm --filter bot build

# Перезапуск
pm2 restart gymbuddy-server gymbuddy-bot
```

## Troubleshooting

### Частые проблемы

1. **Ошибка подключения к MongoDB**
   - Проверьте, что MongoDB запущен
   - Проверьте правильность MONGODB_URI

2. **Ошибки CORS**
   - Убедитесь, что домены правильно настроены
   - Проверьте, что используется HTTPS в продакшене

3. **Ошибки аутентификации**
   - Проверьте правильность BOT_TOKEN
   - Убедитесь, что JWT_SECRET достаточно длинный

4. **Rate limiting**
   - Проверьте настройки rate limiting
   - Убедитесь, что trust proxy настроен правильно
