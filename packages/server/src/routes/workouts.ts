import { Router } from 'express';
import { z } from 'zod';
import type { SetEntry, WorkoutItem } from 'shared/types.js';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { WorkoutModel } from '../models/Workout.js';
import { calculateVolume, epley1RM } from '../lib/progression.js';

const router = Router();

const setSchema = z.object({
  weight: z.number().nullable().optional(),
  reps: z.number().int().nonnegative(),
  repsMax: z.number().int().optional(),
  rpe: z.number().min(0).max(10).nullable().optional(),
  warmup: z.boolean().optional(),
  isBodyweight: z.boolean().optional(),
  note: z.string().optional(),
});

const workoutItemSchema = z.object({
  exerciseId: z.string(),
  exerciseName: z.string(),
  notes: z.string().optional(),
  sets: z.array(setSchema),
});

const workoutSchema = z.object({
  id: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата должна быть в формате YYYY-MM-DD'),
  status: z.enum(['draft', 'done']).default('draft'),
  items: z.array(workoutItemSchema),
});

const operationsSchema = z.object({
  operations: z.array(
    z.object({
      type: z.enum(['add', 'update', 'remove']),
      exerciseId: z.string(),
      exerciseName: z.string().optional(),
      setIndex: z.number().int().nonnegative().optional(),
      set: setSchema.optional(),
    }),
  ),
});

type SetInput = z.infer<typeof setSchema>;
type WorkoutItemInput = z.infer<typeof workoutItemSchema>;

const toSetEntry = (set: SetInput): SetEntry => ({
  weight: set.weight ?? null,
  reps: set.reps,
  repsMax: set.repsMax,
  rpe: set.rpe ?? null,
  warmup: set.warmup ?? false,
  isBodyweight: set.isBodyweight ?? false,
  note: set.note,
});

const toWorkoutItem = (item: WorkoutItemInput): WorkoutItem => {
  const normalizedSets = item.sets.map(toSetEntry);
  const volume = calculateVolume(normalizedSets);
  const workingSets = normalizedSets.filter((set) => !set.warmup);
  const topSet = [...workingSets].reverse().find((set) => (set.weight ?? 0) > 0);
  const estimated1RM =
    topSet && topSet.weight ? epley1RM(topSet.weight, topSet.reps) : undefined;
  return {
    exerciseId: item.exerciseId,
    exerciseName: item.exerciseName,
    notes: item.notes,
    sets: normalizedSets,
    volume,
    estimated1RM,
  };
};

const syncItem = (item: WorkoutItem, target: WorkoutItemInput) => {
  const normalized = toWorkoutItem(target);
  item.sets.splice(0, item.sets.length, ...normalized.sets);
  item.volume = normalized.volume;
  item.estimated1RM = normalized.estimated1RM;
  item.notes = normalized.notes;
};

router.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const { from, to } = req.query;
  const filter: Record<string, unknown> = { userId: req.auth.userId };
  if (typeof from === 'string' || typeof to === 'string') {
    filter.date = {};
    if (typeof from === 'string') {
      (filter.date as Record<string, unknown>).$gte = from;
    }
    if (typeof to === 'string') {
      (filter.date as Record<string, unknown>).$lte = to;
    }
  }
  const workouts = await WorkoutModel.find(filter).sort({ date: -1 }).limit(30);
  return res.json(workouts);
});

router.post('/', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const parsed = workoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid payload' });
  }

  const payload = parsed.data;
  const items = payload.items.map(toWorkoutItem);

  let workout;
  if (payload.id) {
    workout = await WorkoutModel.findOneAndUpdate(
      { _id: payload.id, userId: req.auth.userId },
      { $set: { date: payload.date, status: payload.status, items } },
      { new: true },
    );
  } else {
    workout = await WorkoutModel.findOneAndUpdate(
      { userId: req.auth.userId, date: payload.date },
      { $set: { status: payload.status, items, date: payload.date } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  if (!workout) {
    return res.status(404).json({ message: 'Workout not found' });
  }

  return res.status(payload.id ? 200 : 201).json(workout);
});

router.patch('/:id/sets', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const parsed = operationsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid operations' });
  }

  const workout = await WorkoutModel.findOne({ _id: req.params.id, userId: req.auth.userId });
  if (!workout) {
    return res.status(404).json({ message: 'Workout not found' });
  }

  for (const operation of parsed.data.operations) {
    const item = workout.items.find((entry) => entry.exerciseId === operation.exerciseId);
    if (!item) {
      if (operation.type === 'add' && operation.set) {
        const newItem = toWorkoutItem({
          exerciseId: operation.exerciseId,
          exerciseName: operation.exerciseName ?? operation.exerciseId,
          notes: undefined,
          sets: [operation.set],
        });
        workout.items.push(newItem);
      }
      continue;
    }

    const currentSets = item.sets as unknown as SetInput[];
    if (operation.type === 'add' && operation.set) {
      currentSets.push(operation.set);
    }
    if (operation.type === 'update' && operation.set && operation.setIndex !== undefined) {
      if (operation.setIndex >= 0 && operation.setIndex < currentSets.length) {
        currentSets[operation.setIndex] = operation.set;
      }
    }
    if (operation.type === 'remove' && operation.setIndex !== undefined) {
      if (operation.setIndex >= 0 && operation.setIndex < currentSets.length) {
        currentSets.splice(operation.setIndex, 1);
      }
    }

    syncItem(item, {
      exerciseId: item.exerciseId,
      exerciseName: item.exerciseName,
      notes: item.notes,
      sets: currentSets,
    });
  }

  workout.markModified('items');
  await workout.save();
  return res.json(workout);
});

export default router;
