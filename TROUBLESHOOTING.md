# Troubleshooting Guide

## Обзор

Этот документ описывает процедуры диагностики и решения проблем в GymBuddy.

## Диагностика проблем

### 1. Системные проверки

#### Проверка статуса сервисов
```bash
#!/bin/bash
# check-services.sh

echo "=== Service Status ==="

# Проверка Docker контейнеров
echo "Docker containers:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Проверка процессов Node.js
echo "Node.js processes:"
ps aux | grep node | grep -v grep

# Проверка портов
echo "Open ports:"
netstat -tulpn | grep -E ":(8080|27017|5173)"

# Проверка дискового пространства
echo "Disk usage:"
df -h

# Проверка памяти
echo "Memory usage:"
free -h
```

#### Проверка логов
```bash
#!/bin/bash
# check-logs.sh

echo "=== Recent Logs ==="

# Логи сервера
echo "Server logs:"
tail -n 20 packages/server/logs/combined.log

# Логи бота
echo "Bot logs:"
tail -n 20 packages/bot/logs/bot.log

# Логи веб-приложения
echo "Web app logs:"
tail -n 20 packages/webapp/logs/webapp.log

# Системные логи
echo "System logs:"
journalctl -u gymbuddy-server --since "1 hour ago" --no-pager
```

### 2. Проверка подключений

#### Тест API
```bash
#!/bin/bash
# test-api.sh

API_URL="http://localhost:8080"

echo "=== API Health Check ==="

# Проверка health endpoint
echo "Health check:"
curl -s "$API_URL/health" | jq .

# Проверка аутентификации
echo "Auth test:"
curl -s -X POST "$API_URL/auth/telegram/validate" \
  -H "Content-Type: application/json" \
  -d '{"initData":"test"}' | jq .

# Проверка rate limiting
echo "Rate limit test:"
for i in {1..5}; do
  curl -s "$API_URL/health" | jq .
done
```

#### Тест базы данных
```bash
#!/bin/bash
# test-database.sh

echo "=== Database Connection Test ==="

# Проверка подключения к MongoDB
echo "MongoDB connection:"
mongosh --eval "db.adminCommand('ping')" gymbuddy

# Проверка коллекций
echo "Collections:"
mongosh --eval "db.getCollectionNames()" gymbuddy

# Проверка индексов
echo "Indexes:"
mongosh --eval "db.workouts.getIndexes()" gymbuddy
mongosh --eval "db.users.getIndexes()" gymbuddy
mongosh --eval "db.exercises.getIndexes()" gymbuddy

# Проверка статистики
echo "Database stats:"
mongosh --eval "db.stats()" gymbuddy
```

### 3. Проверка производительности

#### Мониторинг ресурсов
```bash
#!/bin/bash
# monitor-resources.sh

echo "=== Resource Monitoring ==="

# CPU использование
echo "CPU usage:"
top -bn1 | grep "Cpu(s)"

# Память
echo "Memory usage:"
cat /proc/meminfo | grep -E "MemTotal|MemAvailable|MemFree"

# Дисковое I/O
echo "Disk I/O:"
iostat -x 1 1

# Сетевой трафик
echo "Network traffic:"
iftop -t -s 10
```

#### Профилирование Node.js
```bash
#!/bin/bash
# profile-nodejs.sh

echo "=== Node.js Profiling ==="

# Профилирование CPU
echo "CPU profiling:"
node --prof packages/server/dist/index.js &
SERVER_PID=$!
sleep 30
kill $SERVER_PID

# Анализ профиля
node --prof-process isolate-*.log

# Профилирование памяти
echo "Memory profiling:"
node --inspect packages/server/dist/index.js
# Открыть chrome://inspect в браузере
```

## Частые проблемы

### 1. Проблемы с установкой

#### Ошибка "pnpm command not found"
```bash
# Решение
npm install -g pnpm

# Альтернативно
curl -fsSL https://get.pnpm.io/install.sh | sh -
source ~/.bashrc
```

#### Ошибка "Node.js version not supported"
```bash
# Проверка версии
node --version

# Установка через nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
```

#### Ошибка "Permission denied"
```bash
# Исправление прав доступа
sudo chown -R $(whoami) ~/.npm
sudo chown -R $(whoami) ~/.pnpm

# Альтернативно
sudo chmod -R 755 ~/.npm
sudo chmod -R 755 ~/.pnpm
```

### 2. Проблемы с зависимостями

#### Ошибка "Module not found"
```bash
# Очистка и переустановка
rm -rf node_modules
rm pnpm-lock.yaml
pnpm install

# Проверка версий
pnpm list
pnpm outdated
```

#### Ошибка "TypeScript compilation"
```bash
# Пересборка типов
pnpm --filter shared run build
pnpm --filter server run build
pnpm --filter bot run build
pnpm --filter webapp run build

# Проверка конфигурации
pnpm --filter server run tsc --noEmit
```

#### Ошибка "ESLint configuration"
```bash
# Проверка конфигурации
pnpm lint

# Автоисправление
pnpm lint:fix

# Проверка конкретного файла
pnpm --filter server run lint src/index.ts
```

### 3. Проблемы с базой данных

#### Ошибка подключения к MongoDB
```bash
# Проверка статуса MongoDB
docker-compose ps
docker-compose logs mongo

# Перезапуск MongoDB
docker-compose restart mongo

# Проверка подключения
mongosh --eval "db.adminCommand('ping')" gymbuddy
```

#### Ошибка "Database connection failed"
```bash
# Проверка переменных окружения
echo $MONGODB_URI

# Тест подключения
mongosh $MONGODB_URI

# Проверка сети
telnet localhost 27017
```

#### Ошибка "Collection not found"
```bash
# Создание базы данных
mongosh gymbuddy

# Заполнение тестовыми данными
pnpm seed

# Проверка коллекций
mongosh --eval "db.getCollectionNames()" gymbuddy
```

### 4. Проблемы с сервером

#### Ошибка "Port already in use"
```bash
# Поиск процесса на порту
lsof -i :8080

# Завершение процесса
kill -9 <PID>

# Альтернативный порт
PORT=8081 pnpm --filter server dev
```

#### Ошибка "JWT secret not set"
```bash
# Проверка переменных окружения
cat packages/server/.env

# Установка JWT секрета
echo "JWT_SECRET=your_very_secure_jwt_secret_min_32_chars" >> packages/server/.env

# Проверка валидности
node -e "console.log(process.env.JWT_SECRET?.length)"
```

#### Ошибка "CORS policy"
```bash
# Проверка CORS настроек
grep -A 10 "cors" packages/server/src/index.ts

# Тест CORS
curl -H "Origin: http://localhost:5173" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS \
     http://localhost:8080/workouts
```

### 5. Проблемы с ботом

#### Ошибка "Bot token invalid"
```bash
# Проверка токена
echo $BOT_TOKEN

# Получение нового токена у @BotFather
# /newbot или /token

# Тест токена
curl "https://api.telegram.org/bot$BOT_TOKEN/getMe"
```

#### Ошибка "Webhook failed"
```bash
# Проверка URL веб-приложения
echo $WEBAPP_URL

# Тест доступности
curl $WEBAPP_URL

# Проверка SSL сертификата
openssl s_client -connect api.gymbuddy.com:443
```

#### Ошибка "Parse error"
```bash
# Проверка парсера
pnpm --filter shared test

# Тест парсинга
node -e "console.log(require('./packages/shared/src/utils/parseSet.js').parseSet('80x5'))"

# Проверка входных данных
echo "80x5@7" | node -e "console.log(require('./packages/shared/src/utils/parseSet.js').parseSet(require('fs').readFileSync(0, 'utf8')))"
```

### 6. Проблемы с веб-приложением

#### Ошибка "Vite dev server"
```bash
# Перезапуск dev сервера
pnpm --filter webapp dev

# Очистка кэша
rm -rf packages/webapp/node_modules/.vite

# Проверка портов
netstat -tulpn | grep :5173
```

#### Ошибка "Build failed"
```bash
# Проверка типов
pnpm --filter webapp run build

# Исправление ошибок TypeScript
pnpm --filter webapp run type-check

# Проверка зависимостей
pnpm --filter webapp run lint
```

#### Ошибка "API connection"
```bash
# Проверка API URL
echo $VITE_API_BASE_URL

# Тест API
curl $VITE_API_BASE_URL/health

# Проверка CORS
curl -H "Origin: http://localhost:5173" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: X-Requested-With" \
     -X OPTIONS \
     $VITE_API_BASE_URL/health
```

## Отладка

### 1. Логирование

#### Включение debug логов
```bash
# Все модули
DEBUG=* pnpm dev

# Конкретный модуль
DEBUG=gymbuddy:* pnpm dev

# Сервер
DEBUG=express:* pnpm --filter server dev

# Бот
DEBUG=grammy:* pnpm --filter bot dev
```

#### Структурированные логи
```bash
# Проверка логов сервера
tail -f packages/server/logs/server.log

# Проверка логов бота
tail -f packages/bot/logs/bot.log

# Фильтрация логов
grep "ERROR" packages/server/logs/combined.log
grep "workout" packages/server/logs/combined.log
```

### 2. Профилирование

#### Node.js профилирование
```bash
# Профилирование сервера
node --prof packages/server/dist/index.js

# Анализ профиля
node --prof-process isolate-*.log

# Профилирование памяти
node --inspect packages/server/dist/index.js
# Открыть chrome://inspect в браузере
```

#### MongoDB профилирование
```bash
# Включение профилирования
mongosh gymbuddy
db.setProfilingLevel(2, { slowms: 100 })

# Просмотр медленных запросов
db.system.profile.find().sort({ ts: -1 }).limit(5)

# Анализ запросов
db.system.profile.find({ duration: { $gt: 100 } })
```

### 3. Мониторинг

#### Системные ресурсы
```bash
# Использование памяти
ps aux | grep node

# Использование CPU
top -p $(pgrep node)

# Использование диска
df -h
du -sh packages/*/node_modules
```

#### Сетевые соединения
```bash
# Активные соединения
netstat -tulpn | grep :8080

# Проверка портов
lsof -i :8080
lsof -i :27017

# Мониторинг трафика
iftop -t -s 10
```

## Восстановление

### 1. Резервное копирование

#### MongoDB backup
```bash
# Создание бэкапа
mongodump --uri="mongodb://localhost:27017/gymbuddy" --out=./backup

# Восстановление
mongorestore --uri="mongodb://localhost:27017/gymbuddy" ./backup/gymbuddy
```

#### Файлы проекта
```bash
# Создание архива
tar -czf gymbuddy-backup-$(date +%Y%m%d).tar.gz .

# Восстановление
tar -xzf gymbuddy-backup-20240101.tar.gz
```

### 2. Сброс к начальному состоянию

#### Очистка базы данных
```bash
# Удаление всех данных
mongosh gymbuddy
db.dropDatabase()

# Заполнение тестовыми данными
pnpm seed
```

#### Очистка проекта
```bash
# Удаление зависимостей
rm -rf node_modules
rm pnpm-lock.yaml

# Переустановка
pnpm install
```

### 3. Восстановление после ошибок

#### Git reset
```bash
# Отмена последних изменений
git reset --hard HEAD~1

# Отмена до конкретного коммита
git reset --hard <commit-hash>
```

#### Stash изменений
```bash
# Сохранение изменений
git stash

# Восстановление изменений
git stash pop
```

## Получение помощи

### 1. Документация

#### Внутренняя документация
- README.md - основная документация
- DEVELOPMENT.md - руководство по разработке
- DEPLOYMENT.md - инструкции по развертыванию
- SECURITY.md - руководство по безопасности
- TESTING.md - руководство по тестированию
- TROUBLESHOOTING.md - руководство по устранению неполадок

#### Внешняя документация
- [Node.js](https://nodejs.org/docs/)
- [MongoDB](https://docs.mongodb.com/)
- [Vue.js](https://vuejs.org/guide/)
- [Express.js](https://expressjs.com/)
- [Grammy](https://grammy.dev/)

### 2. Сообщество

#### GitHub
- Issues - сообщения об ошибках
- Discussions - общие вопросы
- Pull Requests - предложения изменений

#### Контакты
- Email: support@gymbuddy.com
- Telegram: @gymbuddy_support
- Discord: GymBuddy Community

### 3. Профессиональная поддержка

#### Коммерческая поддержка
- Техническая поддержка 24/7
- Консультации по архитектуре
- Помощь с развертыванием
- Обучение команды

#### Контакты
- Email: enterprise@gymbuddy.com
- Phone: +1 (555) 123-4567
- Website: https://gymbuddy.com/enterprise

## Заключение

Руководство по устранению неполадок GymBuddy включает:

1. **Диагностика** - системные проверки, логи, подключения
2. **Частые проблемы** - установка, зависимости, база данных, сервер, бот, веб-приложение
3. **Отладка** - логирование, профилирование, мониторинг
4. **Восстановление** - backup, сброс, восстановление после ошибок
5. **Поддержка** - документация, сообщество, профессиональная поддержка

Регулярное тестирование и мониторинг помогают предотвратить проблемы и быстро их решать.