export enum BodyPart {
  Chest = 'chest',
  Back = 'back',
  Legs = 'legs',
  Shoulders = 'shoulders',
  Arms = 'arms',
  Core = 'core',
  FullBody = 'full_body',
}

export enum ExerciseType {
  Compound = 'compound',
  Accessory = 'accessory',
  Isolation = 'isolation',
  Cardio = 'cardio',
  Mobility = 'mobility',
}

export interface User {
  id: string;
  telegramId: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  bodyPart: BodyPart;
  type: ExerciseType;
  userId?: string;
  isPublic: boolean;
  aliases?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SetEntry {
  weight: number | null;
  reps: number;
  repsMax?: number;
  rpe?: number | null;
  warmup?: boolean;
  isBodyweight?: boolean;
  note?: string;
}

export interface WorkoutItem {
  exerciseId: string;
  exerciseName: string;
  notes?: string;
  sets: SetEntry[];
  templateId?: string;
  volume?: number;
  estimated1RM?: number;
}

export interface Workout {
  id: string;
  userId: string;
  date: string; // ISO date
  status: 'draft' | 'done';
  items: WorkoutItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Template {
  id: string;
  name: string;
  userId: string;
  items: Array<Pick<WorkoutItem, 'exerciseId' | 'exerciseName' | 'sets'>>;
  createdAt: string;
  updatedAt: string;
}
