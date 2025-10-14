import { describe, expect, it } from 'vitest';
import { parseSet } from '../src/utils/parseSet.js';

describe('parseSet', () => {
  it('parses simple weight and reps', () => {
    expect(parseSet('80x5')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });

  it('parses weight reps with rpe', () => {
    expect(parseSet('80x5@7')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: 7, warmup: false, isBodyweight: false },
    ]);
  });

  it('parses multi set notation', () => {
    expect(parseSet('80x5x3')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });

  it('parses warmup sequences', () => {
    expect(parseSet('w:40x5,50x5')).toEqual([
      { weight: 40, reps: 5, repsMax: undefined, rpe: null, warmup: true, isBodyweight: false },
      { weight: 50, reps: 5, repsMax: undefined, rpe: null, warmup: true, isBodyweight: false },
    ]);
  });

  it('parses bodyweight sets', () => {
    expect(parseSet('bw x 12')).toEqual([
      { weight: null, reps: 12, repsMax: undefined, rpe: null, warmup: false, isBodyweight: true },
    ]);
  });

  it('parses rep ranges', () => {
    expect(parseSet('70x6-8')).toEqual([
      { weight: 70, reps: 6, repsMax: 8, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });

  it('parses same weight different reps', () => {
    expect(parseSet('80x5,5,4')).toEqual([
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
      { weight: 80, reps: 5, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
      { weight: 80, reps: 4, repsMax: undefined, rpe: null, warmup: false, isBodyweight: false },
    ]);
  });
});
