# Monitoring Guide

## Обзор

Этот документ описывает систему мониторинга GymBuddy, включая метрики, логирование, алерты и дашборды.

## Архитектура мониторинга

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Applications  │    │   Infrastructure │    │   Business      │
│   (Node.js)     │    │   (Docker/K8s)   │    │   Metrics       │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────┴─────────────┐
                    │      Prometheus           │
                    │      (Metrics Store)      │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │      Grafana              │
                    │      (Dashboards)         │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │      AlertManager         │
                    │      (Alerts)             │
                    └───────────────────────────┘
```

## Метрики

### 1. Application метрики

#### HTTP метрики
```typescript
import { register, Counter, Histogram, Gauge } from 'prom-client';

// HTTP запросы
const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.1, 0.5, 1, 2, 5, 10],
});

const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

const httpRequestSize = new Histogram({
  name: 'http_request_size_bytes',
  help: 'Size of HTTP requests in bytes',
  labelNames: ['method', 'route'],
  buckets: [100, 1000, 10000, 100000, 1000000],
});

const httpResponseSize = new Histogram({
  name: 'http_response_size_bytes',
  help: 'Size of HTTP responses in bytes',
  labelNames: ['method', 'route', 'status'],
  buckets: [100, 1000, 10000, 100000, 1000000],
});
```

#### Business метрики
```typescript
// Тренировки
const workoutCreated = new Counter({
  name: 'workouts_created_total',
  help: 'Total number of workouts created',
  labelNames: ['user_id', 'status'],
});

const workoutCompleted = new Counter({
  name: 'workouts_completed_total',
  help: 'Total number of workouts completed',
  labelNames: ['user_id'],
});

const workoutDuration = new Histogram({
  name: 'workout_duration_seconds',
  help: 'Duration of workout sessions in seconds',
  labelNames: ['user_id'],
  buckets: [60, 300, 600, 1800, 3600],
});

// Упражнения
const exerciseSearched = new Counter({
  name: 'exercises_searched_total',
  help: 'Total number of exercise searches',
  labelNames: ['query_length', 'result_count'],
});

const exerciseCreated = new Counter({
  name: 'exercises_created_total',
  help: 'Total number of exercises created',
  labelNames: ['body_part', 'type'],
});

// Пользователи
const userRegistered = new Counter({
  name: 'users_registered_total',
  help: 'Total number of users registered',
  labelNames: ['source'],
});

const userActive = new Gauge({
  name: 'users_active_total',
  help: 'Total number of active users',
  labelNames: ['timeframe'],
});
```

#### System метрики
```typescript
// Память
const memoryUsage = new Gauge({
  name: 'nodejs_memory_usage_bytes',
  help: 'Node.js memory usage in bytes',
  labelNames: ['type'],
});

// CPU
const cpuUsage = new Gauge({
  name: 'nodejs_cpu_usage_percent',
  help: 'Node.js CPU usage percentage',
});

// Event Loop
const eventLoopLag = new Gauge({
  name: 'nodejs_eventloop_lag_seconds',
  help: 'Node.js event loop lag in seconds',
});

// Database
const dbConnections = new Gauge({
  name: 'mongodb_connections_total',
  help: 'Total number of MongoDB connections',
  labelNames: ['state'],
});

const dbQueryDuration = new Histogram({
  name: 'mongodb_query_duration_seconds',
  help: 'Duration of MongoDB queries in seconds',
  labelNames: ['collection', 'operation'],
  buckets: [0.001, 0.01, 0.1, 0.5, 1, 5],
});
```

### 2. Infrastructure метрики

#### Docker метрики
```yaml
# docker-compose.yml
version: '3.8'
services:
  prometheus:
    image: prom/prometheus
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/etc/prometheus/console_libraries'
      - '--web.console.templates=/etc/prometheus/consoles'
      - '--web.enable-lifecycle'

  node-exporter:
    image: prom/node-exporter
    ports:
      - "9100:9100"
    volumes:
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
      - /:/rootfs:ro
    command:
      - '--path.procfs=/host/proc'
      - '--path.rootfs=/rootfs'
      - '--path.sysfs=/host/sys'
      - '--collector.filesystem.mount-points-exclude=^/(sys|proc|dev|host|etc)($$|/)'

  mongodb-exporter:
    image: percona/mongodb_exporter
    ports:
      - "9216:9216"
    environment:
      - MONGODB_URI=mongodb://mongo:27017
    depends_on:
      - mongo
```

#### Kubernetes метрики
```yaml
# k8s-monitoring.yaml
apiVersion: v1
kind: Service
metadata:
  name: gymbuddy-metrics
  labels:
    app: gymbuddy
spec:
  ports:
  - port: 3000
    targetPort: 3000
    name: metrics
  selector:
    app: gymbuddy
---
apiVersion: v1
kind: ServiceMonitor
metadata:
  name: gymbuddy-metrics
spec:
  selector:
    matchLabels:
      app: gymbuddy
  endpoints:
  - port: metrics
    path: /metrics
    interval: 30s
```

### 3. Custom метрики

#### Middleware для метрик
```typescript
import { Request, Response, NextFunction } from 'express';

export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route?.path || req.path;
    
    httpRequestDuration
      .labels(req.method, route, res.statusCode.toString())
      .observe(duration);
    
    httpRequestTotal
      .labels(req.method, route, res.statusCode.toString())
      .inc();
    
    httpRequestSize
      .labels(req.method, route)
      .observe(parseInt(req.get('content-length') || '0'));
    
    httpResponseSize
      .labels(req.method, route, res.statusCode.toString())
      .observe(parseInt(res.get('content-length') || '0'));
  });
  
  next();
};
```

#### Business метрики middleware
```typescript
export const businessMetricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const originalSend = res.send;
  
  res.send = function(data) {
    // Метрики для создания тренировок
    if (req.method === 'POST' && req.path === '/workouts') {
      const workout = JSON.parse(data);
      workoutCreated
        .labels(req.auth?.userId || 'anonymous', workout.status)
        .inc();
    }
    
    // Метрики для завершения тренировок
    if (req.method === 'POST' && req.path === '/workouts' && req.body.status === 'done') {
      workoutCompleted
        .labels(req.auth?.userId || 'anonymous')
        .inc();
    }
    
    return originalSend.call(this, data);
  };
  
  next();
};
```

## Логирование

### 1. Структурированное логирование

#### Winston конфигурация
```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'gymbuddy-server' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ],
});

export default logger;
```

#### Request логирование
```typescript
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  
  logger.info('Request started', {
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    userId: req.auth?.userId,
  });
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.info('Request completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      userId: req.auth?.userId,
    });
  });
  
  next();
};
```

#### Error логирование
```typescript
export const errorLogger = (error: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Request error', {
    error: error.message,
    stack: error.stack,
    method: req.method,
    url: req.url,
    userId: req.auth?.userId,
    ip: req.ip,
  });
  
  next(error);
};
```

### 2. ELK Stack

#### Elasticsearch конфигурация
```yaml
# docker-compose.yml
version: '3.8'
services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
    ports:
      - "9200:9200"
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data

  logstash:
    image: docker.elastic.co/logstash/logstash:8.11.0
    ports:
      - "5044:5044"
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:8.11.0
    ports:
      - "5601:5601"
    environment:
      - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
    depends_on:
      - elasticsearch
```

#### Logstash конфигурация
```ruby
# logstash.conf
input {
  beats {
    port => 5044
  }
}

filter {
  if [fields][service] == "gymbuddy" {
    grok {
      match => { "message" => "%{TIMESTAMP_ISO8601:timestamp} %{LOGLEVEL:level} %{GREEDYDATA:message}" }
    }
    
    date {
      match => [ "timestamp", "ISO8601" ]
    }
    
    if [message] =~ /Request/ {
      grok {
        match => { "message" => "Request %{WORD:action} %{GREEDYDATA:details}" }
      }
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "gymbuddy-logs-%{+YYYY.MM.dd}"
  }
}
```

### 3. Centralized логирование

#### Fluentd конфигурация
```yaml
# fluentd-config.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fluentd-config
data:
  fluent.conf: |
    <source>
      @type tail
      path /var/log/containers/gymbuddy*.log
      pos_file /var/log/fluentd-containers.log.pos
      tag kubernetes.*
      format json
    </source>
    
    <filter kubernetes.**>
      @type kubernetes_metadata
    </filter>
    
    <match kubernetes.**>
      @type elasticsearch
      host elasticsearch
      port 9200
      index_name gymbuddy-logs
    </match>
```

## Алерты

### 1. AlertManager конфигурация

#### alertmanager.yml
```yaml
global:
  smtp_smarthost: 'localhost:587'
  smtp_from: 'alerts@gymbuddy.com'

route:
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h
  receiver: 'web.hook'

receivers:
- name: 'web.hook'
  webhook_configs:
  - url: 'http://localhost:5001/'
  
- name: 'email'
  email_configs:
  - to: 'admin@gymbuddy.com'
    subject: 'GymBuddy Alert: {{ .GroupLabels.alertname }}'
    body: |
      {{ range .Alerts }}
      Alert: {{ .Annotations.summary }}
      Description: {{ .Annotations.description }}
      {{ end }}

- name: 'slack'
  slack_configs:
  - api_url: 'https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK'
    channel: '#alerts'
    title: 'GymBuddy Alert'
    text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'
```

### 2. Prometheus правила

#### prometheus-rules.yml
```yaml
groups:
- name: gymbuddy.rules
  rules:
  # High response time
  - alert: HighResponseTime
    expr: histogram_quantile(0.95, http_request_duration_seconds_bucket) > 0.1
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High response time detected"
      description: "95th percentile response time is above 100ms for 5 minutes"
      
  # High error rate
  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.01
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "High error rate detected"
      description: "Error rate is above 1% for 5 minutes"
      
  # High memory usage
  - alert: HighMemoryUsage
    expr: nodejs_memory_usage_bytes{type="heapUsed"} / nodejs_memory_usage_bytes{type="heapTotal"} > 0.8
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High memory usage detected"
      description: "Memory usage is above 80% for 5 minutes"
      
  # Database connection issues
  - alert: DatabaseConnectionIssues
    expr: mongodb_connections_total{state="active"} / mongodb_connections_total{state="total"} > 0.9
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Database connection issues"
      description: "Database connection pool is above 90% utilization"
      
  # Service down
  - alert: ServiceDown
    expr: up == 0
    for: 1m
    labels:
      severity: critical
    annotations:
      summary: "Service is down"
      description: "Service {{ $labels.instance }} is down"
      
  # Rate limit exceeded
  - alert: RateLimitExceeded
    expr: rate(http_requests_total{status="429"}[5m]) > 0.1
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Rate limit exceeded"
      description: "Rate limit exceeded for 5 minutes"
```

### 3. Custom алерты

#### Business алерты
```yaml
groups:
- name: gymbuddy.business.rules
  rules:
  # Unusual workout activity
  - alert: UnusualWorkoutActivity
    expr: rate(workouts_created_total[1h]) > 100
    for: 10m
    labels:
      severity: warning
    annotations:
      summary: "Unusual workout activity detected"
      description: "Workout creation rate is above 100/hour for 10 minutes"
      
  # High user registration
  - alert: HighUserRegistration
    expr: rate(users_registered_total[1h]) > 50
    for: 10m
    labels:
      severity: info
    annotations:
      summary: "High user registration rate"
      description: "User registration rate is above 50/hour for 10 minutes"
      
  # Low user activity
  - alert: LowUserActivity
    expr: users_active_total{timeframe="1h"} < 10
    for: 30m
    labels:
      severity: warning
    annotations:
      summary: "Low user activity detected"
      description: "Active users below 10 for 30 minutes"
```

## Дашборды

### 1. Grafana дашборды

#### System дашборд
```json
{
  "dashboard": {
    "title": "GymBuddy System Overview",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total[5m])",
            "legendFormat": "{{ method }} {{ route }}"
          }
        ]
      },
      {
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, http_request_duration_seconds_bucket)",
            "legendFormat": "95th percentile"
          },
          {
            "expr": "histogram_quantile(0.50, http_request_duration_seconds_bucket)",
            "legendFormat": "50th percentile"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_requests_total{status=~"5.."}[5m])",
            "legendFormat": "5xx errors"
          },
          {
            "expr": "rate(http_requests_total{status=~"4.."}[5m])",
            "legendFormat": "4xx errors"
          }
        ]
      },
      {
        "title": "Memory Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "nodejs_memory_usage_bytes{type="heapUsed"}",
            "legendFormat": "Heap Used"
          },
          {
            "expr": "nodejs_memory_usage_bytes{type="heapTotal"}",
            "legendFormat": "Heap Total"
          }
        ]
      }
    ]
  }
}
```

#### Business дашборд
```json
{
  "dashboard": {
    "title": "GymBuddy Business Metrics",
    "panels": [
      {
        "title": "Workouts Created",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(workouts_created_total[1h])",
            "legendFormat": "{{ status }}"
          }
        ]
      },
      {
        "title": "Active Users",
        "type": "singlestat",
        "targets": [
          {
            "expr": "users_active_total{timeframe="1h"}",
            "legendFormat": "Active Users (1h)"
          }
        ]
      },
      {
        "title": "Exercise Searches",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(exercises_searched_total[1h])",
            "legendFormat": "Searches/hour"
          }
        ]
      },
      {
        "title": "User Registration",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(users_registered_total[1h])",
            "legendFormat": "{{ source }}"
          }
        ]
      }
    ]
  }
}
```

### 2. Custom дашборды

#### Performance дашборд
```typescript
// Performance metrics dashboard
const performanceDashboard = {
  title: 'GymBuddy Performance',
  panels: [
    {
      title: 'API Performance',
      type: 'graph',
      targets: [
        {
          expr: 'histogram_quantile(0.95, http_request_duration_seconds_bucket)',
          legendFormat: '95th percentile'
        },
        {
          expr: 'histogram_quantile(0.50, http_request_duration_seconds_bucket)',
          legendFormat: '50th percentile'
        }
      ]
    },
    {
      title: 'Database Performance',
      type: 'graph',
      targets: [
        {
          expr: 'histogram_quantile(0.95, mongodb_query_duration_seconds_bucket)',
          legendFormat: '{{ collection }} {{ operation }}'
        }
      ]
    },
    {
      title: 'Memory Usage',
      type: 'graph',
      targets: [
        {
          expr: 'nodejs_memory_usage_bytes{type="heapUsed"}',
          legendFormat: 'Heap Used'
        }
      ]
    }
  ]
};
```

## Мониторинг в продакшене

### 1. Kubernetes мониторинг

#### Prometheus Operator
```yaml
# prometheus-operator.yaml
apiVersion: monitoring.coreos.com/v1
kind: Prometheus
metadata:
  name: gymbuddy-prometheus
spec:
  serviceAccountName: prometheus
  serviceMonitorSelector:
    matchLabels:
      app: gymbuddy
  ruleSelector:
    matchLabels:
      app: gymbuddy
  resources:
    requests:
      memory: 400Mi
  storage:
    volumeClaimTemplate:
      spec:
        storageClassName: fast-ssd
        resources:
          requests:
            storage: 50Gi
```

#### ServiceMonitor
```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: gymbuddy-metrics
  labels:
    app: gymbuddy
spec:
  selector:
    matchLabels:
      app: gymbuddy
  endpoints:
  - port: metrics
    path: /metrics
    interval: 30s
```

### 2. Cloud мониторинг

#### AWS CloudWatch
```typescript
import AWS from 'aws-sdk';

const cloudwatch = new AWS.CloudWatch();

// Отправка custom метрик
const putMetric = async (metricName: string, value: number, unit: string) => {
  await cloudwatch.putMetricData({
    Namespace: 'GymBuddy',
    MetricData: [
      {
        MetricName: metricName,
        Value: value,
        Unit: unit,
        Timestamp: new Date(),
      },
    ],
  }).promise();
};

// Отправка метрик каждые 5 минут
setInterval(async () => {
  const memUsage = process.memoryUsage();
  await putMetric('MemoryUsage', memUsage.heapUsed, 'Bytes');
  await putMetric('MemoryTotal', memUsage.heapTotal, 'Bytes');
}, 300000);
```

#### Google Cloud Monitoring
```typescript
import { MonitoringServiceClient } from '@google-cloud/monitoring';

const client = new MonitoringServiceClient();

const createTimeSeries = async (metricName: string, value: number) => {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
  const projectName = `projects/${projectId}`;
  
  const request = {
    name: projectName,
    timeSeries: [
      {
        metric: {
          type: `custom.googleapis.com/${metricName}`,
        },
        resource: {
          type: 'global',
        },
        points: [
          {
            interval: {
              endTime: {
                seconds: Date.now() / 1000,
              },
            },
            value: {
              doubleValue: value,
            },
          },
        ],
      },
    ],
  };
  
  await client.createTimeSeries(request);
};
```

### 3. APM (Application Performance Monitoring)

#### New Relic
```typescript
import newrelic from 'newrelic';

// Custom метрики
newrelic.recordMetric('Custom/WorkoutsCreated', 1);
newrelic.recordMetric('Custom/WorkoutDuration', duration);

// Custom события
newrelic.recordCustomEvent('WorkoutCompleted', {
  userId: req.auth.userId,
  workoutId: workout.id,
  duration: duration,
  exercises: workout.items.length,
});

// Custom трассировка
newrelic.startWebTransaction('/workouts', () => {
  // Логика создания тренировки
});
```

#### DataDog
```typescript
import { StatsD } from 'node-statsd';

const statsd = new StatsD({
  host: process.env.DATADOG_HOST,
  port: process.env.DATADOG_PORT,
  prefix: 'gymbuddy.',
});

// Метрики
statsd.increment('workouts.created');
statsd.timing('workout.duration', duration);
statsd.gauge('users.active', activeUsers);

// События
statsd.event('Workout Completed', 'User completed a workout', {
  userId: req.auth.userId,
  workoutId: workout.id,
});
```

## Заключение

Система мониторинга GymBuddy включает:

1. **Метрики** - Application, Infrastructure, Business
2. **Логирование** - Структурированные логи, ELK Stack
3. **Алерты** - Prometheus правила, AlertManager
4. **Дашборды** - Grafana, Custom дашборды
5. **Продакшен** - Kubernetes, Cloud мониторинг, APM

Регулярный мониторинг обеспечивает высокую доступность и производительность системы.