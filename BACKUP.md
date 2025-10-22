# Backup Guide

## Обзор

Этот документ описывает стратегии резервного копирования GymBuddy, включая базу данных, файлы конфигурации и код.

## Архитектура backup

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Production    │    │   Backup        │    │   Recovery      │
│   Environment   │    │   Storage       │    │   Environment   │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────┴─────────────┐
                    │      Backup               │
                    │      Scheduler            │
                    └───────────────────────────┘
```

## База данных

### 1. MongoDB Backup

#### Локальный backup
```bash
#!/bin/bash
# backup-mongodb.sh

# Переменные
BACKUP_DIR="/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="gymbuddy"
MONGODB_URI="mongodb://localhost:27017"

# Создание директории
mkdir -p $BACKUP_DIR

# Создание backup
mongodump --uri="$MONGODB_URI/$DB_NAME" --out="$BACKUP_DIR/$DATE"

# Сжатие backup
tar -czf "$BACKUP_DIR/$DATE.tar.gz" -C "$BACKUP_DIR" "$DATE"

# Удаление несжатой версии
rm -rf "$BACKUP_DIR/$DATE"

# Удаление старых backup (старше 30 дней)
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete

echo "Backup completed: $BACKUP_DIR/$DATE.tar.gz"
```

#### Автоматический backup
```bash
# Добавление в crontab
# Каждый день в 2:00 AM
0 2 * * * /path/to/backup-mongodb.sh >> /var/log/backup.log 2>&1

# Каждый час
0 * * * * /path/to/backup-mongodb.sh >> /var/log/backup.log 2>&1
```

#### Docker backup
```bash
#!/bin/bash
# backup-mongodb-docker.sh

CONTAINER_NAME="gymbuddy-mongo"
BACKUP_DIR="/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)

# Создание backup через Docker
docker exec $CONTAINER_NAME mongodump --db gymbuddy --out /backup

# Копирование backup из контейнера
docker cp $CONTAINER_NAME:/backup "$BACKUP_DIR/$DATE"

# Сжатие
tar -czf "$BACKUP_DIR/$DATE.tar.gz" -C "$BACKUP_DIR" "$DATE"

# Очистка
rm -rf "$BACKUP_DIR/$DATE"
docker exec $CONTAINER_NAME rm -rf /backup

echo "Docker backup completed: $BACKUP_DIR/$DATE.tar.gz"
```

### 2. MongoDB Atlas Backup

#### Автоматический backup
```typescript
// MongoDB Atlas автоматически создает backup
// Настройка через Atlas UI:
// 1. Перейти в Cluster → Backup
// 2. Настроить расписание backup
// 3. Выбрать retention policy
// 4. Включить point-in-time recovery
```

#### Programmatic backup
```typescript
import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI);

const createBackup = async () => {
  try {
    await client.connect();
    const db = client.db('gymbuddy');
    
    // Создание backup через Atlas API
    const response = await fetch('https://cloud.mongodb.com/api/atlas/v1.0/groups/{GROUP_ID}/clusters/{CLUSTER_NAME}/backup/snapshots', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.ATLAS_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        description: `Backup ${new Date().toISOString()}`,
        retentionInDays: 30,
      }),
    });
    
    const result = await response.json();
    console.log('Backup created:', result);
  } catch (error) {
    console.error('Backup failed:', error);
  } finally {
    await client.close();
  }
};
```

### 3. Восстановление MongoDB

#### Локальное восстановление
```bash
#!/bin/bash
# restore-mongodb.sh

BACKUP_FILE="$1"
DB_NAME="gymbuddy"
MONGODB_URI="mongodb://localhost:27017"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

# Распаковка backup
tar -xzf "$BACKUP_FILE"

# Восстановление
mongorestore --uri="$MONGODB_URI" --db="$DB_NAME" "$BACKUP_FILE"

echo "Restore completed from $BACKUP_FILE"
```

#### Docker восстановление
```bash
#!/bin/bash
# restore-mongodb-docker.sh

BACKUP_FILE="$1"
CONTAINER_NAME="gymbuddy-mongo"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

# Распаковка backup
tar -xzf "$BACKUP_FILE"

# Копирование backup в контейнер
docker cp "$BACKUP_FILE" $CONTAINER_NAME:/backup

# Восстановление
docker exec $CONTAINER_NAME mongorestore --db gymbuddy /backup

echo "Docker restore completed from $BACKUP_FILE"
```

## Файлы конфигурации

### 1. Environment файлы

#### Backup конфигурации
```bash
#!/bin/bash
# backup-config.sh

BACKUP_DIR="/backups/config"
DATE=$(date +%Y%m%d_%H%M%S)

# Создание директории
mkdir -p $BACKUP_DIR

# Backup .env файлов
cp packages/server/.env "$BACKUP_DIR/server.env.$DATE"
cp packages/bot/.env "$BACKUP_DIR/bot.env.$DATE"
cp packages/webapp/.env "$BACKUP_DIR/webapp.env.$DATE"

# Backup конфигурационных файлов
cp .eslintrc.cjs "$BACKUP_DIR/eslintrc.cjs.$DATE"
cp .prettierrc "$BACKUP_DIR/prettierrc.$DATE"
cp docker-compose.yml "$BACKUP_DIR/docker-compose.yml.$DATE"

# Сжатие
tar -czf "$BACKUP_DIR/config_$DATE.tar.gz" -C "$BACKUP_DIR" .

# Удаление временных файлов
rm -f "$BACKUP_DIR"/*.env.$DATE
rm -f "$BACKUP_DIR"/*.cjs.$DATE
rm -f "$BACKUP_DIR"/*.yml.$DATE

echo "Config backup completed: $BACKUP_DIR/config_$DATE.tar.gz"
```

### 2. Docker конфигурация

#### Backup Docker volumes
```bash
#!/bin/bash
# backup-docker-volumes.sh

BACKUP_DIR="/backups/docker"
DATE=$(date +%Y%m%d_%H%M%S)
VOLUME_NAME="gymbuddy_mongo-data"

# Создание backup volume
docker run --rm -v $VOLUME_NAME:/data -v $BACKUP_DIR:/backup alpine tar czf /backup/mongo-data_$DATE.tar.gz -C /data .

echo "Docker volume backup completed: $BACKUP_DIR/mongo-data_$DATE.tar.gz"
```

#### Восстановление Docker volumes
```bash
#!/bin/bash
# restore-docker-volumes.sh

BACKUP_FILE="$1"
VOLUME_NAME="gymbuddy_mongo-data"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

# Восстановление volume
docker run --rm -v $VOLUME_NAME:/data -v $(dirname $BACKUP_FILE):/backup alpine tar xzf /backup/$(basename $BACKUP_FILE) -C /data

echo "Docker volume restore completed from $BACKUP_FILE"
```

## Код и репозиторий

### 1. Git backup

#### Backup репозитория
```bash
#!/bin/bash
# backup-git.sh

BACKUP_DIR="/backups/git"
DATE=$(date +%Y%m%d_%H%M%S)
REPO_DIR="/path/to/gymbuddy"

# Создание директории
mkdir -p $BACKUP_DIR

# Создание bare репозитория
git clone --bare $REPO_DIR "$BACKUP_DIR/gymbuddy_$DATE.git"

# Сжатие
tar -czf "$BACKUP_DIR/gymbuddy_$DATE.tar.gz" -C "$BACKUP_DIR" "gymbuddy_$DATE.git"

# Удаление несжатой версии
rm -rf "$BACKUP_DIR/gymbuddy_$DATE.git"

echo "Git backup completed: $BACKUP_DIR/gymbuddy_$DATE.tar.gz"
```

#### Восстановление репозитория
```bash
#!/bin/bash
# restore-git.sh

BACKUP_FILE="$1"
RESTORE_DIR="/path/to/restore"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

# Распаковка backup
tar -xzf "$BACKUP_FILE"

# Восстановление репозитория
git clone "$BACKUP_FILE" $RESTORE_DIR

echo "Git restore completed to $RESTORE_DIR"
```

### 2. Code backup

#### Backup исходного кода
```bash
#!/bin/bash
# backup-code.sh

BACKUP_DIR="/backups/code"
DATE=$(date +%Y%m%d_%H%M%S)
SOURCE_DIR="/path/to/gymbuddy"

# Создание директории
mkdir -p $BACKUP_DIR

# Исключение ненужных файлов
tar --exclude='node_modules' \
    --exclude='.git' \
    --exclude='dist' \
    --exclude='*.log' \
    --exclude='.env' \
    -czf "$BACKUP_DIR/code_$DATE.tar.gz" -C "$SOURCE_DIR" .

echo "Code backup completed: $BACKUP_DIR/code_$DATE.tar.gz"
```

## Cloud backup

### 1. AWS S3

#### Backup в S3
```typescript
import AWS from 'aws-sdk';

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

const uploadBackup = async (filePath: string, bucketName: string) => {
  const fileName = path.basename(filePath);
  
  const params = {
    Bucket: bucketName,
    Key: `backups/${fileName}`,
    Body: fs.createReadStream(filePath),
    ContentType: 'application/gzip',
  };
  
  try {
    const result = await s3.upload(params).promise();
    console.log('Backup uploaded:', result.Location);
    return result.Location;
  } catch (error) {
    console.error('Upload failed:', error);
    throw error;
  }
};

// Автоматический backup
const autoBackup = async () => {
  const backupFile = await createMongoBackup();
  await uploadBackup(backupFile, 'gymbuddy-backups');
};
```

#### Восстановление из S3
```typescript
const downloadBackup = async (fileName: string, bucketName: string) => {
  const params = {
    Bucket: bucketName,
    Key: `backups/${fileName}`,
  };
  
  try {
    const result = await s3.getObject(params).promise();
    fs.writeFileSync(`/tmp/${fileName}`, result.Body);
    console.log('Backup downloaded:', fileName);
    return `/tmp/${fileName}`;
  } catch (error) {
    console.error('Download failed:', error);
    throw error;
  }
};
```

### 2. Google Cloud Storage

#### Backup в GCS
```typescript
import { Storage } from '@google-cloud/storage';

const storage = new Storage({
  projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
  keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
});

const uploadBackup = async (filePath: string, bucketName: string) => {
  const fileName = path.basename(filePath);
  
  try {
    await storage.bucket(bucketName).upload(filePath, {
      destination: `backups/${fileName}`,
      metadata: {
        contentType: 'application/gzip',
      },
    });
    
    console.log('Backup uploaded to GCS:', fileName);
  } catch (error) {
    console.error('GCS upload failed:', error);
    throw error;
  }
};
```

### 3. Azure Blob Storage

#### Backup в Azure
```typescript
import { BlobServiceClient } from '@azure/storage-blob';

const blobServiceClient = BlobServiceClient.fromConnectionString(
  process.env.AZURE_STORAGE_CONNECTION_STRING
);

const uploadBackup = async (filePath: string, containerName: string) => {
  const fileName = path.basename(filePath);
  const containerClient = blobServiceClient.getContainerClient(containerName);
  const blockBlobClient = containerClient.getBlockBlobClient(`backups/${fileName}`);
  
  try {
    await blockBlobClient.uploadFile(filePath);
    console.log('Backup uploaded to Azure:', fileName);
  } catch (error) {
    console.error('Azure upload failed:', error);
    throw error;
  }
};
```

## Автоматизация backup

### 1. Cron jobs

#### Настройка cron
```bash
# Редактирование crontab
crontab -e

# Добавление задач
# MongoDB backup каждый день в 2:00 AM
0 2 * * * /path/to/backup-mongodb.sh >> /var/log/backup.log 2>&1

# Config backup каждый день в 3:00 AM
0 3 * * * /path/to/backup-config.sh >> /var/log/backup.log 2>&1

# Code backup каждую неделю в воскресенье в 4:00 AM
0 4 * * 0 /path/to/backup-code.sh >> /var/log/backup.log 2>&1

# Очистка старых backup каждый день в 5:00 AM
0 5 * * * find /backups -name "*.tar.gz" -mtime +30 -delete
```

### 2. Systemd timers

#### Создание timer
```ini
# /etc/systemd/system/gymbuddy-backup.timer
[Unit]
Description=GymBuddy Backup Timer
Requires=gymbuddy-backup.service

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
```

#### Создание service
```ini
# /etc/systemd/system/gymbuddy-backup.service
[Unit]
Description=GymBuddy Backup Service

[Service]
Type=oneshot
ExecStart=/path/to/backup-all.sh
User=backup
Group=backup
```

#### Активация
```bash
# Перезагрузка systemd
sudo systemctl daemon-reload

# Включение timer
sudo systemctl enable gymbuddy-backup.timer

# Запуск timer
sudo systemctl start gymbuddy-backup.timer

# Проверка статуса
sudo systemctl status gymbuddy-backup.timer
```

### 3. Kubernetes CronJob

#### Создание CronJob
```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: gymbuddy-backup
spec:
  schedule: "0 2 * * *"  # Каждый день в 2:00 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: mongo:6
            command:
            - /bin/bash
            - -c
            - |
              mongodump --uri="$MONGODB_URI" --out=/backup
              tar -czf /backup/backup-$(date +%Y%m%d_%H%M%S).tar.gz -C /backup .
              aws s3 cp /backup/backup-*.tar.gz s3://gymbuddy-backups/
            env:
            - name: MONGODB_URI
              valueFrom:
                secretKeyRef:
                  name: mongodb-secret
                  key: uri
            - name: AWS_ACCESS_KEY_ID
              valueFrom:
                secretKeyRef:
                  name: aws-secret
                  key: access-key-id
            - name: AWS_SECRET_ACCESS_KEY
              valueFrom:
                secretKeyRef:
                  name: aws-secret
                  key: secret-access-key
            volumeMounts:
            - name: backup-storage
              mountPath: /backup
          volumes:
          - name: backup-storage
            persistentVolumeClaim:
              claimName: backup-pvc
          restartPolicy: OnFailure
```

## Мониторинг backup

### 1. Backup статус

#### Проверка backup
```bash
#!/bin/bash
# check-backup.sh

BACKUP_DIR="/backups"
DAYS_THRESHOLD=1

# Проверка последнего backup
LAST_BACKUP=$(find $BACKUP_DIR -name "*.tar.gz" -type f -printf '%T@ %p\n' | sort -n | tail -1 | cut -d' ' -f2-)

if [ -z "$LAST_BACKUP" ]; then
  echo "ERROR: No backup found"
  exit 1
fi

# Проверка возраста backup
BACKUP_AGE=$(($(date +%s) - $(stat -c %Y "$LAST_BACKUP")))
AGE_DAYS=$((BACKUP_AGE / 86400))

if [ $AGE_DAYS -gt $DAYS_THRESHOLD ]; then
  echo "ERROR: Backup is $AGE_DAYS days old"
  exit 1
fi

echo "OK: Backup is $AGE_DAYS days old"
```

#### Backup метрики
```typescript
import { StatsD } from 'node-statsd';

const statsd = new StatsD({
  host: process.env.STATSD_HOST,
  port: process.env.STATSD_PORT,
});

const recordBackupMetrics = (backupType: string, success: boolean, duration: number) => {
  statsd.increment(`backup.${backupType}.${success ? 'success' : 'failure'}`);
  statsd.timing(`backup.${backupType}.duration`, duration);
  
  if (success) {
    statsd.gauge(`backup.${backupType}.last_success`, Date.now());
  }
};
```

### 2. Алерты backup

#### Prometheus правила
```yaml
groups:
- name: backup.rules
  rules:
  - alert: BackupFailed
    expr: backup_success == 0
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Backup failed"
      description: "Backup {{ $labels.type }} failed"
      
  - alert: BackupTooOld
    expr: time() - backup_last_success > 86400
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Backup too old"
      description: "Backup {{ $labels.type }} is older than 24 hours"
```

## Disaster Recovery

### 1. Recovery Plan

#### Recovery процедуры
```bash
#!/bin/bash
# disaster-recovery.sh

echo "Starting disaster recovery..."

# 1. Восстановление инфраструктуры
echo "Step 1: Restoring infrastructure"
docker-compose up -d mongo

# 2. Восстановление базы данных
echo "Step 2: Restoring database"
./restore-mongodb.sh /backups/mongodb/latest.tar.gz

# 3. Восстановление конфигурации
echo "Step 3: Restoring configuration"
./restore-config.sh /backups/config/latest.tar.gz

# 4. Восстановление кода
echo "Step 4: Restoring code"
./restore-code.sh /backups/code/latest.tar.gz

# 5. Запуск сервисов
echo "Step 5: Starting services"
pnpm install
pnpm build
pnpm dev

echo "Disaster recovery completed"
```

### 2. Testing Recovery

#### Тестирование backup
```bash
#!/bin/bash
# test-backup.sh

BACKUP_FILE="$1"
TEST_DB="gymbuddy_test"

if [ -z "$BACKUP_FILE" ]; then
  echo "Usage: $0 <backup_file.tar.gz>"
  exit 1
fi

# Создание тестовой базы
mongorestore --uri="mongodb://localhost:27017" --db="$TEST_DB" "$BACKUP_FILE"

# Проверка данных
WORKOUT_COUNT=$(mongosh --quiet --eval "db.workouts.countDocuments()" "$TEST_DB")
USER_COUNT=$(mongosh --quiet --eval "db.users.countDocuments()" "$TEST_DB")

echo "Test restore completed:"
echo "  Workouts: $WORKOUT_COUNT"
echo "  Users: $USER_COUNT"

# Очистка тестовой базы
mongosh --eval "db.dropDatabase()" "$TEST_DB"
```

## Заключение

Стратегия backup GymBuddy включает:

1. **База данных** - MongoDB backup и восстановление
2. **Конфигурация** - Environment файлы и Docker конфигурация
3. **Код** - Git репозиторий и исходный код
4. **Cloud** - AWS S3, Google Cloud Storage, Azure Blob
5. **Автоматизация** - Cron jobs, Systemd timers, Kubernetes CronJob
6. **Мониторинг** - Backup статус, метрики, алерты
7. **Disaster Recovery** - План восстановления и тестирование

Регулярное тестирование backup и recovery процедур обеспечивает надежность системы.