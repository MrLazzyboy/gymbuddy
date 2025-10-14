import { parseSet } from 'shared/utils/parseSet.js';
import type { SetEntry } from 'shared/types.js';

export interface ParsedInput {
  exercise: string;
  sets: SetEntry[];
}

const SET_START = /(w[:\s]|bw|bodyweight|\d)/i;

export const parseExerciseInput = (input: string): ParsedInput => {
  const normalized = input.trim();
  if (!normalized) {
    return { exercise: '', sets: [] };
  }
  const index = normalized.search(SET_START);
  if (index <= 0) {
    return { exercise: normalized, sets: [] };
  }
  const exercise = normalized.slice(0, index).trim();
  const setPart = normalized.slice(index).trim();
  return {
    exercise,
    sets: parseSet(setPart),
  };
};

export { parseSet } from 'shared/utils/parseSet.js';
