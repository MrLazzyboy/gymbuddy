import { Router } from 'express';
import { z } from 'zod';
import { validateTelegramInitData } from '../auth/telegram.js';
import { ENV } from '../env.js';
import { UserModel } from '../models/User.js';
import { createAuthToken } from '../middleware/auth.js';

const router = Router();

const validateBody = z.object({
  initData: z.string().min(1),
});

router.post('/telegram/validate', async (req, res) => {
  const parsed = validateBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid payload' });
  }

  const validation = validateTelegramInitData(parsed.data.initData, ENV.botToken);
  if (!validation.valid || !validation.user) {
    return res.status(401).json({ message: 'Invalid Telegram data' });
  }

  const payload = validation.user;
  const user = await UserModel.findOneAndUpdate(
    { telegramId: payload.id },
    {
      $set: {
        telegramId: payload.id,
        firstName: payload.first_name,
        lastName: payload.last_name,
        username: payload.username,
        languageCode: payload.language_code,
        photoUrl: payload.photo_url,
      },
    },
    { upsert: true, new: true },
  );

  const token = createAuthToken({ userId: user.id, telegramId: user.telegramId });

  return res.json({ token, user });
});

export default router;
