import { Router } from 'express';
import { z } from 'zod';
import { BodyPart, ExerciseType } from 'shared/types.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { ExerciseModel } from '../models/Exercise.js';

const router = Router();

router.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const mine = req.query.mine === '1';
  const search = typeof req.query.query === 'string' ? req.query.query : '';
  const filter: Record<string, unknown> = {};

  if (mine) {
    filter.userId = req.auth.userId;
  } else {
    filter.$or = [{ isPublic: true }, { userId: req.auth.userId }];
  }

  if (search) {
    filter.name = { $regex: search, $options: 'i' };
  }

  const exercises = await ExerciseModel.find(filter).sort({ name: 1 }).limit(50);
  return res.json(exercises);
});

const createSchema = z.object({
  name: z.string().min(2),
  bodyPart: z.nativeEnum(BodyPart),
  type: z.nativeEnum(ExerciseType),
  aliases: z.array(z.string()).optional(),
});

router.post('/', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid payload' });
  }

  const exercise = await ExerciseModel.create({
    ...parsed.data,
    userId: req.auth.userId,
    isPublic: false,
  });

  return res.status(201).json(exercise);
});

export default router;
