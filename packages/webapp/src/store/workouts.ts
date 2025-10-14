import { defineStore } from 'pinia';
import { openDB, type DBSchema } from 'idb';
import type { Workout, WorkoutItem, SetEntry } from 'shared/types.js';
import api from '../api/client';

interface WorkoutDraft {
  id?: string;
  date: string;
  status: 'draft' | 'done';
  items: WorkoutItem[];
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface GymBuddyDB extends DBSchema {
  drafts: {
    key: string;
    value: WorkoutDraft;
  };
  queue: {
    key: number;
    value: { type: 'save' | 'finish'; draft: WorkoutDraft };
  };
}

const STEP = 2.5;

const calculateVolume = (sets: SetEntry[]) =>
  sets.reduce((acc, set) => {
    if (set.weight && set.weight > 0 && set.reps > 0) {
      return acc + set.weight * set.reps;
    }
    return acc;
  }, 0);

const epley1RM = (weight: number, reps: number) => {
  if (weight <= 0 || reps <= 0) {
    return 0;
  }
  return weight * (1 + reps / 30);
};

const enhanceItem = (item: WorkoutItem): WorkoutItem => {
  const workingSets = item.sets.filter((set) => !set.warmup);
  const topSet = [...workingSets].reverse().find((set) => (set.weight ?? 0) > 0);
  return {
    ...item,
    volume: calculateVolume(item.sets),
    estimated1RM: topSet && topSet.weight ? epley1RM(topSet.weight, topSet.reps) : undefined,
  };
};

const createDraft = (date: string): WorkoutDraft => ({
  date,
  status: 'draft',
  items: [],
});

let dbPromise: Promise<ReturnType<typeof openDB<GymBuddyDB>>> | null = null;

const getDb = async () => {
  if (!dbPromise) {
    dbPromise = openDB<GymBuddyDB>('gymbuddy', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts');
        }
        if (!db.objectStoreNames.contains('queue')) {
          db.createObjectStore('queue', { autoIncrement: true });
        }
      },
    });
  }
  return dbPromise;
};

export const useWorkoutsStore = defineStore('workouts', {
  state: () => ({
    draft: null as WorkoutDraft | null,
    history: [] as Workout[],
    syncing: false,
  }),
  getters: {
    hasDraft: (state) => Boolean(state.draft && state.draft.items.length > 0),
  },
  actions: {
    async ensureDraft(date: string) {
      const db = await getDb();
      const stored = await (await db).get('drafts', date);
      this.draft = stored ?? createDraft(date);
      return this.draft;
    },
    async persistDraft() {
      if (!this.draft) return;
      const db = await getDb();
      await (await db).put('drafts', this.draft, this.draft.date);
    },
    async removeDraft(date: string) {
      const db = await getDb();
      await (await db).delete('drafts', date);
      if (this.draft?.date === date) {
        this.draft = null;
      }
    },
    async addExercise(name: string) {
      if (!this.draft) return;
      const id = `${name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
      const item: WorkoutItem = enhanceItem({
        exerciseId: id,
        exerciseName: name,
        notes: undefined,
        sets: [],
        volume: 0,
        estimated1RM: undefined,
      });
      this.draft.items.push(item);
      await this.persistDraft();
    },
    async removeExercise(exerciseId: string) {
      if (!this.draft) return;
      this.draft.items = this.draft.items.filter((item) => item.exerciseId !== exerciseId);
      await this.persistDraft();
    },
    async addSet(exerciseId: string, set: SetEntry) {
      if (!this.draft) return;
      const item = this.draft.items.find((entry) => entry.exerciseId === exerciseId);
      if (!item) return;
      item.sets.push(set);
      Object.assign(item, enhanceItem(item));
      await this.persistDraft();
      this.queueDraft();
    },
    async updateSet(exerciseId: string, index: number, set: SetEntry) {
      if (!this.draft) return;
      const item = this.draft.items.find((entry) => entry.exerciseId === exerciseId);
      if (!item || index < 0 || index >= item.sets.length) return;
      item.sets[index] = set;
      Object.assign(item, enhanceItem(item));
      await this.persistDraft();
      this.queueDraft();
    },
    async removeSet(exerciseId: string, index: number) {
      if (!this.draft) return;
      const item = this.draft.items.find((entry) => entry.exerciseId === exerciseId);
      if (!item || index < 0 || index >= item.sets.length) return;
      item.sets.splice(index, 1);
      Object.assign(item, enhanceItem(item));
      await this.persistDraft();
      this.queueDraft();
    },
    getRecommendations(exerciseId: string) {
      const latest = this.history.find((workout) =>
        workout.items.some((item) => item.exerciseId === exerciseId),
      );
      if (!latest) {
        return { decrease: null, same: null, increase: null };
      }
      const item = latest.items.find((entry) => entry.exerciseId === exerciseId);
      if (!item) {
        return { decrease: null, same: null, increase: null };
      }
      const workingSets = item.sets.filter((set) => !set.warmup);
      if (workingSets.length === 0) {
        return { decrease: null, same: null, increase: null };
      }
      const base = workingSets[workingSets.length - 1].weight ?? 0;
      const target = workingSets[0]?.repsMax ?? workingSets[0]?.reps ?? 0;
      const metTarget = workingSets.every((set) => set.reps >= (set.repsMax ?? target));
      return {
        decrease: base ? Math.max(base - STEP, 0) : null,
        same: base || null,
        increase: base ? (metTarget ? base + STEP : base) : null,
      };
    },
    async queueDraft() {
      if (!this.draft) return;
      const db = await getDb();
      await (await db).add('queue', { type: 'save', draft: this.draft });
      this.syncQueue();
    },
    async syncQueue() {
      if (!navigator.onLine || this.syncing) {
        return;
      }
      this.syncing = true;
      try {
        const db = await getDb();
        const tx = (await db).transaction('queue', 'readwrite');
        const store = tx.store;
        let cursor = await store.openCursor();
        while (cursor) {
          const entry = cursor.value;
          try {
            await api.post('/workouts', entry.draft);
            await cursor.delete();
          } catch (error) {
            console.warn('Sync failed, keep queued', error);
            break;
          }
          cursor = await cursor.continue();
        }
        await tx.done;
      } finally {
        this.syncing = false;
      }
    },
    async finishWorkout() {
      if (!this.draft) return;
      this.draft.status = 'done';
      try {
        const { data } = await api.post<Workout>('/workouts', this.draft);
        this.history.unshift(data);
        await this.removeDraft(this.draft.date);
      } catch (error) {
        await this.queueDraft();
      }
    },
    async loadHistory() {
      const { data } = await api.get<Workout[]>('/workouts');
      this.history = data;
    },
  },
});
