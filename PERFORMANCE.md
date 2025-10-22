# Performance Guide

## Обзор

Этот документ описывает стратегии оптимизации производительности GymBuddy и методы мониторинга системы.

## Метрики производительности

### 1. Ключевые показатели

#### API Performance
- **Response Time**: < 100ms для 95% запросов
- **Throughput**: > 1000 RPS
- **Error Rate**: < 0.1%
- **Availability**: 99.9% uptime

#### Database Performance
- **Query Time**: < 50ms для 95% запросов
- **Connection Pool**: 80% utilization
- **Index Hit Rate**: > 95%
- **Cache Hit Rate**: > 90%

#### Frontend Performance
- **First Contentful Paint**: < 1.5s
- **Largest Contentful Paint**: < 2.5s
- **Cumulative Layout Shift**: < 0.1
- **First Input Delay**: < 100ms

## Оптимизация сервера

### 1. Node.js оптимизация

#### Event Loop
```typescript
// Мониторинг event loop
const { performance, PerformanceObserver } = require('perf_hooks');

const obs = new PerformanceObserver((list) => {
  const entries = list.getEntries();
  entries.forEach((entry) => {
    if (entry.duration > 10) {
      console.warn(`Slow operation: ${entry.name} took ${entry.duration}ms`);
    }
  });
});

obs.observe({ entryTypes: ['measure'] });
```

#### Memory Management
```typescript
// Мониторинг памяти
setInterval(() => {
  const memUsage = process.memoryUsage();
  console.log('Memory Usage:', {
    rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
    heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`,
    heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`,
    external: `${Math.round(memUsage.external / 1024 / 1024)} MB`,
  });
}, 30000);
```

#### Cluster Mode
```typescript
// Использование cluster для многопроцессорности
import cluster from 'cluster';
import os from 'os';

if (cluster.isMaster) {
  const numCPUs = os.cpus().length;
  
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }
  
  cluster.on('exit', (worker) => {
    console.log(`Worker ${worker.process.pid} died`);
    cluster.fork();
  });
} else {
  // Запуск сервера
  require('./src/index.js');
}
```

### 2. Express.js оптимизация

#### Middleware оптимизация
```typescript
// Оптимизация middleware порядка
app.use(compression()); // Сжатие ответов
app.use(helmet()); // Безопасность заголовков
app.use(cors()); // CORS
app.use(express.json({ limit: '10mb' })); // Парсинг JSON
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // Парсинг URL

// Rate limiting
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 100 запросов
  standardHeaders: true,
  legacyHeaders: false,
}));
```

#### Response оптимизация
```typescript
// Кэширование ответов
const cache = new Map();

app.get('/workouts', authenticate, (req, res) => {
  const cacheKey = `workouts:${req.auth.userId}`;
  const cached = cache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < 300000) { // 5 минут
    return res.json(cached.data);
  }
  
  // Выполнение запроса
  const workouts = await WorkoutModel.find({ userId: req.auth.userId });
  
  // Сохранение в кэш
  cache.set(cacheKey, {
    data: workouts,
    timestamp: Date.now(),
  });
  
  res.json(workouts);
});
```

### 3. MongoDB оптимизация

#### Connection Pooling
```typescript
// Оптимизация подключений
mongoose.connect(ENV.mongoUri, {
  maxPoolSize: 10, // Максимум 10 подключений
  serverSelectionTimeoutMS: 5000, // 5 секунд
  socketTimeoutMS: 45000, // 45 секунд
  bufferCommands: false, // Отключить буферизацию
  bufferMaxEntries: 0, // Отключить буферизацию
});
```

#### Query оптимизация
```typescript
// Эффективные запросы
const workouts = await WorkoutModel
  .find({ userId: req.auth.userId })
  .select('date status items.exerciseName items.sets') // Только нужные поля
  .sort({ date: -1 })
  .limit(30)
  .lean(); // Возврат plain objects вместо Mongoose documents

// Агрегации для сложных запросов
const stats = await WorkoutModel.aggregate([
  { $match: { userId: ObjectId(userId) } },
  { $unwind: '$items' },
  { $unwind: '$items.sets' },
  { $group: {
    _id: '$items.exerciseId',
    totalVolume: { $sum: { $multiply: ['$items.sets.weight', '$items.sets.reps'] } },
    maxWeight: { $max: '$items.sets.weight' },
    count: { $sum: 1 }
  }},
  { $sort: { totalVolume: -1 } },
  { $limit: 10 }
]);
```

#### Индексы
```typescript
// Создание индексов для оптимизации
WorkoutSchema.index({ userId: 1, date: 1 }, { unique: true });
WorkoutSchema.index({ userId: 1, createdAt: -1 });
WorkoutSchema.index({ date: -1 });
WorkoutSchema.index({ status: 1 });
WorkoutSchema.index({ 'items.exerciseId': 1 });

// Составные индексы
WorkoutSchema.index({ userId: 1, status: 1, date: -1 });
```

## Оптимизация базы данных

### 1. MongoDB оптимизация

#### Sharding (планируется)
```typescript
// Настройка шардинга
sh.shardCollection("gymbuddy.workouts", { userId: 1, date: 1 });
sh.shardCollection("gymbuddy.users", { telegramId: 1 });
```

#### Replica Set
```typescript
// Настройка репликации
const replicaSet = {
  _id: "gymbuddy-rs",
  members: [
    { _id: 0, host: "mongodb-primary:27017" },
    { _id: 1, host: "mongodb-secondary:27017" },
    { _id: 2, host: "mongodb-arbiter:27017", arbiterOnly: true }
  ]
};
```

#### Profiling
```typescript
// Включение профилирования
db.setProfilingLevel(2, { slowms: 100 });

// Просмотр медленных запросов
db.system.profile.find().sort({ ts: -1 }).limit(5);
```

### 2. Кэширование

#### Redis кэширование
```typescript
import Redis from 'ioredis';

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

// Кэширование тренировок
const getWorkouts = async (userId: string) => {
  const cacheKey = `workouts:${userId}`;
  const cached = await redis.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const workouts = await WorkoutModel.find({ userId });
  await redis.setex(cacheKey, 300, JSON.stringify(workouts)); // 5 минут
  
  return workouts;
};
```

#### Memory кэширование
```typescript
// LRU кэш для часто используемых данных
import { LRUCache } from 'lru-cache';

const cache = new LRUCache<string, any>({
  max: 1000,
  ttl: 1000 * 60 * 5, // 5 минут
});

const getCachedData = (key: string) => {
  return cache.get(key);
};

const setCachedData = (key: string, data: any) => {
  cache.set(key, data);
};
```

## Оптимизация фронтенда

### 1. Vue.js оптимизация

#### Lazy Loading
```typescript
// Ленивая загрузка компонентов
const WorkoutView = defineAsyncComponent(() => import('./views/Workout.vue'));
const HistoryView = defineAsyncComponent(() => import('./views/History.vue'));

const routes = [
  { path: '/workout', component: WorkoutView },
  { path: '/history', component: HistoryView },
];
```

#### Virtual Scrolling
```vue
<template>
  <VirtualList
    :items="workouts"
    :item-height="100"
    :container-height="400"
  >
    <template #default="{ item }">
      <WorkoutCard :workout="item" />
    </template>
  </VirtualList>
</template>
```

#### Memoization
```typescript
// Мемоизация вычислений
const expensiveComputation = computed(() => {
  return workouts.value.reduce((acc, workout) => {
    return acc + workout.items.reduce((itemAcc, item) => {
      return itemAcc + (item.volume || 0);
    }, 0);
  }, 0);
});
```

### 2. Bundle оптимизация

#### Code Splitting
```typescript
// Разделение кода по маршрутам
const routes = [
  {
    path: '/workout',
    component: () => import('./views/Workout.vue'),
  },
  {
    path: '/history',
    component: () => import('./views/History.vue'),
  },
];
```

#### Tree Shaking
```typescript
// Импорт только нужных функций
import { parseSet } from 'shared/utils/parseSet.js';
import { calculateVolume } from 'shared/utils/calculations.js';
```

#### Compression
```typescript
// Vite конфигурация для сжатия
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['vue', 'vue-router', 'pinia'],
          ui: ['naive-ui'],
        },
      },
    },
  },
  plugins: [
    compression({
      algorithm: 'gzip',
    }),
  ],
});
```

### 3. PWA оптимизация

#### Service Worker
```typescript
// Кэширование ресурсов
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    event.respondWith(
      caches.open('api-cache').then((cache) => {
        return cache.match(event.request).then((response) => {
          if (response) {
            return response;
          }
          
          return fetch(event.request).then((response) => {
            cache.put(event.request, response.clone());
            return response;
          });
        });
      })
    );
  }
});
```

#### IndexedDB оптимизация
```typescript
// Оптимизация IndexedDB операций
const db = await openDB('gymbuddy', 1, {
  upgrade(db) {
    const store = db.createObjectStore('workouts', { keyPath: 'id' });
    store.createIndex('date', 'date');
    store.createIndex('status', 'status');
  },
});

// Batch операции
const tx = db.transaction('workouts', 'readwrite');
const store = tx.objectStore('workouts');

for (const workout of workouts) {
  store.put(workout);
}

await tx.done;
```

## Мониторинг производительности

### 1. Application Performance Monitoring

#### Prometheus метрики
```typescript
import { register, Counter, Histogram, Gauge } from 'prom-client';

const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
});

const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

const activeConnections = new Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
});
```

#### Custom метрики
```typescript
// Метрики бизнес-логики
const workoutCreated = new Counter({
  name: 'workouts_created_total',
  help: 'Total number of workouts created',
  labelNames: ['user_id'],
});

const exerciseSearched = new Counter({
  name: 'exercises_searched_total',
  help: 'Total number of exercise searches',
  labelNames: ['query_length'],
});
```

### 2. Database мониторинг

#### MongoDB метрики
```typescript
// Мониторинг производительности MongoDB
const dbStats = await db.stats();
console.log('Database Stats:', {
  collections: dbStats.collections,
  dataSize: dbStats.dataSize,
  indexSize: dbStats.indexSize,
  storageSize: dbStats.storageSize,
});

// Мониторинг медленных запросов
const slowQueries = await db.system.profile.find({
  duration: { $gt: 100 }
}).sort({ ts: -1 }).limit(10);
```

#### Connection Pool мониторинг
```typescript
// Мониторинг пула подключений
setInterval(() => {
  const poolStats = mongoose.connection.db.serverConfig.s.pool;
  console.log('Connection Pool Stats:', {
    totalConnections: poolStats.totalConnectionCount,
    availableConnections: poolStats.availableConnectionCount,
    checkedOutConnections: poolStats.checkedOutConnectionCount,
  });
}, 30000);
```

### 3. Frontend мониторинг

#### Web Vitals
```typescript
// Мониторинг Core Web Vitals
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

getCLS(console.log);
getFID(console.log);
getFCP(console.log);
getLCP(console.log);
getTTFB(console.log);
```

#### Performance API
```typescript
// Мониторинг производительности
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.entryType === 'navigation') {
      console.log('Navigation timing:', {
        domContentLoaded: entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart,
        loadComplete: entry.loadEventEnd - entry.loadEventStart,
      });
    }
  }
});

observer.observe({ entryTypes: ['navigation'] });
```

## Load Testing

### 1. Artillery тесты

#### Конфигурация
```yaml
config:
  target: 'http://localhost:8080'
  phases:
    - duration: 60
      arrivalRate: 10
    - duration: 120
      arrivalRate: 50
    - duration: 60
      arrivalRate: 100

scenarios:
  - name: "API Load Test"
    weight: 70
    requests:
      - get:
          url: "/health"
      - post:
          url: "/auth/telegram/validate"
          json:
            initData: "test_data"
      - get:
          url: "/workouts"
          headers:
            Authorization: "Bearer {{ token }}"
  
  - name: "Workout Creation Test"
    weight: 30
    requests:
      - post:
          url: "/workouts"
          headers:
            Authorization: "Bearer {{ token }}"
          json:
            date: "2024-01-01"
            status: "draft"
            items: []
```

#### Запуск тестов
```bash
# Установка Artillery
npm install -g artillery

# Запуск load тестов
artillery run load-test.yml

# Запуск с отчетом
artillery run load-test.yml --output report.json
artillery report report.json
```

### 2. K6 тесты

#### Конфигурация
```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 100 },
    { duration: '2m', target: 200 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 0 },
  ],
};

export default function() {
  let response = http.get('http://localhost:8080/health');
  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 100ms': (r) => r.timings.duration < 100,
  });
  
  sleep(1);
}
```

## Оптимизация в продакшене

### 1. CDN настройка

#### CloudFlare
```typescript
// Настройка кэширования
const cacheHeaders = {
  'Cache-Control': 'public, max-age=31536000', // 1 год
  'CDN-Cache-Control': 'max-age=31536000',
  'CDN-Edge-Control': 'max-age=31536000',
};
```

#### AWS CloudFront
```typescript
// Настройка CloudFront
const cloudFrontConfig = {
  distribution: {
    origins: [
      {
        domainName: 'api.gymbuddy.com',
        originPath: '/api',
      },
    ],
    defaultCacheBehavior: {
      targetOriginId: 'api-origin',
      viewerProtocolPolicy: 'redirect-to-https',
      cachePolicyId: '4135ea2d-6df8-44a3-9df3-4b5a84be39ad',
    },
  },
};
```

### 2. Auto Scaling

#### Kubernetes HPA
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: gymbuddy-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: gymbuddy-server
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

#### AWS Auto Scaling
```typescript
// Настройка Auto Scaling Group
const autoScalingConfig = {
  minSize: 2,
  maxSize: 10,
  desiredCapacity: 3,
  targetGroupARNs: ['arn:aws:elasticloadbalancing:...'],
  healthCheckType: 'ELB',
  healthCheckGracePeriod: 300,
};
```

### 3. Monitoring и Alerting

#### Grafana дашборды
```json
{
  "dashboard": {
    "title": "GymBuddy Performance",
    "panels": [
      {
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, http_request_duration_seconds_bucket)",
            "legendFormat": "95th percentile"
          }
        ]
      },
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "Requests/sec"
          }
        ]
      }
    ]
  }
}
```

#### Alerting правила
```yaml
groups:
- name: gymbuddy.rules
  rules:
  - alert: HighResponseTime
    expr: histogram_quantile(0.95, http_request_duration_seconds_bucket) > 0.1
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High response time detected"
      description: "95th percentile response time is above 100ms"
  
  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.01
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "High error rate detected"
      description: "Error rate is above 1%"
```

## Заключение

Оптимизация производительности GymBuddy включает:

1. **Серверная оптимизация** - Node.js, Express.js, MongoDB
2. **База данных** - индексы, кэширование, мониторинг
3. **Фронтенд** - Vue.js, PWA, bundle оптимизация
4. **Мониторинг** - метрики, алерты, дашборды
5. **Load Testing** - Artillery, K6, нагрузочное тестирование
6. **Продакшен** - CDN, Auto Scaling, мониторинг

Регулярный мониторинг и оптимизация обеспечивают высокую производительность и масштабируемость системы.