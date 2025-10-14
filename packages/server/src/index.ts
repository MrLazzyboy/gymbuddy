import express from 'express';
import cors from 'cors';
import { ENV } from './env.js';
import { connectMongo } from './db.js';
import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';
import exercisesRouter from './routes/exercises.js';
import workoutsRouter from './routes/workouts.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/me', meRouter);
app.use('/exercises', exercisesRouter);
app.use('/workouts', workoutsRouter);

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
