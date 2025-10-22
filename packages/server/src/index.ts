import express from 'express';
import cors from 'cors';
import { ENV } from './env.js';
import { connectMongo } from './db.js';
import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';
import exercisesRouter from './routes/exercises.js';
import workoutsRouter from './routes/workouts.js';
import { generalRateLimit, authRateLimit, workoutRateLimit } from './middleware/rateLimit.js';
import { requestLogger, errorLogger } from './middleware/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] // Замените на ваш домен
    : ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));

// Middleware
app.use(requestLogger);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use(generalRateLimit);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRateLimit, authRouter);
app.use('/me', meRouter);
app.use('/exercises', exercisesRouter);
app.use('/workouts', workoutRateLimit, workoutsRouter);

// Error handling
app.use(notFoundHandler);
app.use(errorLogger);
app.use(errorHandler);

const start = async () => {
  await connectMongo();
  app.listen(ENV.port, () => {
    console.log(`Server listening on port ${ENV.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
