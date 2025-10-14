import type { SetEntry } from '../types.js';

type SegmentContext = {
  weight: number | null;
  isBodyweight: boolean;
  warmup: boolean;
  rpe: number | null;
};

type ParsedSegment = {
  entries: SetEntry[];
  weight?: number | null;
  isBodyweight?: boolean;
};

const WARMUP_PREFIX = /^(?:w|warmup)[:\-\s]+/i;

const normalize = (value: string) =>
  value
    .replace(/[×]/g, 'x')
    .replace(/\s+/g, ' ')
    .trim();

const parseRpe = (value: string): { text: string; rpe: number | null } => {
  if (!value.includes('@')) {
    return { text: value, rpe: null };
  }
  const [head, tail] = value.split('@');
  const maybeRpe = parseFloat(tail.trim());
  return {
    text: head.trim(),
    rpe: Number.isFinite(maybeRpe) ? maybeRpe : null,
  };
};

const parseRepTokens = (
  value: string,
): Array<{ reps: number; repsMax?: number }> => {
  const text = value.trim().replace(/^x/, '').trim();
  if (!text) {
    return [];
  }
  const rangeMatch = text.match(/^(\d+)(?:\s*-\s*)(\d+)$/);
  if (rangeMatch) {
    const min = Number.parseInt(rangeMatch[1], 10);
    const max = Number.parseInt(rangeMatch[2], 10);
    return [
      {
        reps: min,
        repsMax: max,
      },
    ];
  }
  const multiMatch = text.match(/^(\d+)(?:\s*x\s*)(\d+)$/i);
  if (multiMatch) {
    const reps = Number.parseInt(multiMatch[1], 10);
    const count = Number.parseInt(multiMatch[2], 10);
    return Array.from({ length: Number.isFinite(count) ? count : 1 }, () => ({ reps }));
  }
  const numeric = Number.parseFloat(text);
  if (!Number.isFinite(numeric)) {
    return [];
  }
  return [{ reps: numeric }];
};

const parseSegment = (segment: string, ctx: SegmentContext): ParsedSegment => {
  let text = segment.trim();
  if (!text) {
    return { entries: [] };
  }

  let weight: number | null | undefined;
  let isBodyweight: boolean | undefined;

  const bwMatch = text.match(/^(bw|bodyweight)\b/i);
  if (bwMatch) {
    weight = null;
    isBodyweight = true;
    text = text.slice(bwMatch[0].length).trim().replace(/^x/, '').trim();
  } else {
    const weightMatch = text.match(/^(\d+(?:\.\d+)?)(?:\s*x\s*)(.*)$/i);
    if (weightMatch) {
      weight = Number.parseFloat(weightMatch[1]);
      text = weightMatch[2].trim();
      isBodyweight = false;
    }
  }

  if (weight === undefined) {
    weight = ctx.weight;
    isBodyweight = ctx.isBodyweight;
  }

  const repTokens = parseRepTokens(text);
  if (repTokens.length === 0 && ctx.weight === null && weight === null) {
    repTokens.push({ reps: 0 });
  }

  const entries = repTokens.map((token) => ({
    weight: weight ?? null,
    reps: token.reps,
    repsMax: token.repsMax,
    rpe: ctx.rpe,
    warmup: ctx.warmup,
    isBodyweight: isBodyweight ?? ctx.isBodyweight,
  }));

  return { entries, weight, isBodyweight };
};

export const parseSet = (rawInput: string): SetEntry[] => {
  const input = normalize(rawInput);
  if (!input) {
    return [];
  }

  let warmup = false;
  let text = input;
  const warmupMatch = text.match(WARMUP_PREFIX);
  if (warmupMatch) {
    warmup = true;
    text = text.slice(warmupMatch[0].length).trim();
  }

  const { text: withoutRpe, rpe } = parseRpe(text);
  const segments = withoutRpe
    .split(',')
    .map((segment) => segment.trim())
    .filter(Boolean);

  const context: SegmentContext = {
    weight: null,
    isBodyweight: false,
    warmup,
    rpe,
  };

  const entries: SetEntry[] = [];
  for (const segment of segments) {
    const parsed = parseSegment(segment, context);
    if (parsed.weight !== undefined) {
      context.weight = parsed.weight;
    }
    if (parsed.isBodyweight !== undefined) {
      context.isBodyweight = parsed.isBodyweight;
    }
    entries.push(...parsed.entries);
  }

  return entries;
};

export default parseSet;
