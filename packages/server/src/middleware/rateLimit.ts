import rateLimit from 'express-rate-limit';

// Общий rate limit для всех запросов
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 100 запросов за 15 минут
  message: {
    error: 'Слишком много запросов, попробуйте позже',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Строгий rate limit для аутентификации
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 5, // максимум 5 попыток входа за 15 минут
  message: {
    error: 'Слишком много попыток входа, попробуйте позже',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit для создания тренировок
export const workoutRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 минута
  max: 10, // максимум 10 тренировок в минуту
  message: {
    error: 'Слишком много тренировок, попробуйте позже',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
