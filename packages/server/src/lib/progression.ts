import type { WorkoutItem, SetEntry } from 'shared/types.js';

export const epley1RM = (weight: number, reps: number) => {
  if (weight <= 0 || reps <= 0) {
    return 0;
  }
  return weight * (1 + reps / 30);
};

export const calculateVolume = (sets: SetEntry[]) =>
  sets.reduce((acc, set) => {
    if (set.weight && set.weight > 0 && set.reps > 0) {
      return acc + set.weight * set.reps;
    }
    return acc;
  }, 0);

export const getWeightRecommendations = (
  lastItem: WorkoutItem | null | undefined,
  step = 2.5,
) => {
  if (!lastItem) {
    return { decrease: null, same: null, increase: null };
  }
  const workingSets = lastItem.sets.filter((set) => !set.warmup);
  if (workingSets.length === 0) {
    return { decrease: null, same: null, increase: null };
  }
  const baseWeight = workingSets[workingSets.length - 1].weight ?? null;
  if (baseWeight === null) {
    return { decrease: null, same: null, increase: null };
  }
  const targetReps = workingSets[0]?.repsMax ?? workingSets[0]?.reps ?? 0;
  const metTarget = workingSets.every((set) => {
    const target = set.repsMax ?? targetReps;
    return set.reps >= target;
  });

  return {
    decrease: Math.max(baseWeight - step, 0),
    same: baseWeight,
    increase: metTarget ? baseWeight + step : baseWeight,
  };
};
