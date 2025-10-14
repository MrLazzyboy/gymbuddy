<template>
  <div class="workout">
    <header class="workout__header">
      <div>
        <h2>Тренировка {{ date }}</h2>
        <n-button tertiary @click="addExercise">+ упражнение</n-button>
      </div>
      <n-button type="primary" @click="openFinish">Завершить</n-button>
    </header>
    <n-space vertical size="large">
      <n-card v-for="item in items" :key="item.exerciseId">
        <template #header>
          <div class="exercise-header">
            <div>
              <h3>{{ item.exerciseName }}</h3>
              <div class="prev">В прошлый раз: {{ previousSummary(item.exerciseId) }}</div>
            </div>
            <n-button text type="error" @click="removeExercise(item.exerciseId)">Удалить</n-button>
          </div>
        </template>
        <n-space>
          <n-tag size="small" v-for="rec in recommendations(item.exerciseId)" :key="rec.label" :type="rec.type">
            {{ rec.label }}
          </n-tag>
        </n-space>
        <div class="quick-input">
          <n-input
            v-model:value="quickInputs[item.exerciseId]"
            placeholder="80x5@7, 80x5,5,4"
            @keyup.enter="applyQuickInput(item.exerciseId)"
          />
          <n-button secondary type="primary" @click="applyQuickInput(item.exerciseId)">Добавить</n-button>
        </div>
        <table class="sets">
          <thead>
            <tr>
              <th>#</th>
              <th>Вес</th>
              <th>Повторы</th>
              <th>RPE</th>
              <th>Разминка</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(set, index) in item.sets" :key="index">
              <td>{{ index + 1 }}</td>
              <td>
                <n-input-number
                  :value="set.weight ?? undefined"
                  :step="2.5"
                  placeholder="bw"
                  @update:value="(value) => updateSet(item.exerciseId, index, { weight: value ?? null })"
                />
              </td>
              <td>
                <n-input-number
                  :value="set.reps"
                  :min="1"
                  @update:value="(value) => updateSet(item.exerciseId, index, { reps: value ?? 0 })"
                />
              </td>
              <td>
                <n-input-number
                  :value="set.rpe ?? undefined"
                  :min="0"
                  :max="10"
                  :step="0.5"
                  placeholder="—"
                  @update:value="(value) => updateSet(item.exerciseId, index, { rpe: value ?? null })"
                />
              </td>
              <td>
                <n-checkbox :checked="set.warmup === true" @update:checked="(val) => updateSet(item.exerciseId, index, { warmup: val })" />
              </td>
              <td>
                <n-button text type="error" @click="removeSet(item.exerciseId, index)">Удалить</n-button>
              </td>
            </tr>
          </tbody>
        </table>
        <n-button tertiary @click="addEmptySet(item.exerciseId)">+ сет</n-button>
      </n-card>
    </n-space>
    <n-empty v-if="!items.length" description="Добавьте упражнение" />

    <n-modal v-model:show="showFinish">
      <n-card style="width: 320px" title="Обзор тренировки" :bordered="false">
        <p>Общий объём: <strong>{{ totalVolume }}</strong> кг</p>
        <ul class="summary-list">
          <li v-for="item in items" :key="item.exerciseId">
            <div>
              <strong>{{ item.exerciseName }}</strong>
              <span v-if="item.estimated1RM"> · e1RM {{ item.estimated1RM?.toFixed(1) }} кг</span>
              <n-tag v-if="isPr(item)" size="small" type="success">PR!</n-tag>
            </div>
            <small>{{ summarizeSets(item.sets) }}</small>
          </li>
        </ul>
        <template #footer>
          <n-space>
            <n-button @click="showFinish = false" ghost>Отмена</n-button>
            <n-button type="primary" @click="finishWorkout">Сохранить</n-button>
          </n-space>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  NButton,
  NCard,
  NSpace,
  NInput,
  NInputNumber,
  NCheckbox,
  NEmpty,
  NModal,
  NTag,
  useMessage,
} from 'naive-ui';
import type { SetEntry, WorkoutItem } from 'shared/types.js';
import { parseSet } from 'shared/utils/parseSet.js';
import { useWorkoutsStore } from '../store/workouts';

const route = useRoute();
const router = useRouter();
const workoutsStore = useWorkoutsStore();
const message = useMessage();

const date = computed(() => (typeof route.query.date === 'string' ? route.query.date : new Date().toISOString().slice(0, 10)));
const showFinish = ref(false);
const quickInputs = reactive<Record<string, string>>({});

const loadDraft = async () => {
  await workoutsStore.ensureDraft(date.value);
};

onMounted(async () => {
  await loadDraft();
  await workoutsStore.loadHistory();
  workoutsStore.syncQueue();
});

watch(
  () => route.query.date,
  async () => {
    await loadDraft();
  },
);

watch(
  items,
  (next) => {
    next.forEach((item) => {
      if (!(item.exerciseId in quickInputs)) {
        quickInputs[item.exerciseId] = '';
      }
    });
  },
  { immediate: true },
);

const items = computed(() => workoutsStore.draft?.items ?? []);

const addExercise = async () => {
  const name = window.prompt('Название упражнения');
  if (!name) return;
  await workoutsStore.addExercise(name);
};

const removeExercise = async (exerciseId: string) => {
  await workoutsStore.removeExercise(exerciseId);
};

const addEmptySet = async (exerciseId: string) => {
  const empty: SetEntry = { weight: null, reps: 1, rpe: null, warmup: false, isBodyweight: false };
  await workoutsStore.addSet(exerciseId, empty);
};

const applyQuickInput = async (exerciseId: string) => {
  const text = quickInputs[exerciseId];
  if (!text) return;
  const sets = parseSet(text);
  if (!sets.length) {
    message.warning('Не удалось распознать сет');
    return;
  }
  for (const set of sets) {
    await workoutsStore.addSet(exerciseId, set);
  }
  quickInputs[exerciseId] = '';
};

const updateSet = async (exerciseId: string, index: number, patch: Partial<SetEntry>) => {
  const item = workoutsStore.draft?.items.find((entry) => entry.exerciseId === exerciseId);
  if (!item) return;
  const current = item.sets[index];
  const updated: SetEntry = {
    weight: patch.weight !== undefined ? patch.weight : current.weight ?? null,
    reps: patch.reps !== undefined ? patch.reps : current.reps,
    repsMax: patch.repsMax !== undefined ? patch.repsMax : current.repsMax,
    rpe: patch.rpe !== undefined ? patch.rpe : current.rpe ?? null,
    warmup: patch.warmup !== undefined ? patch.warmup : current.warmup ?? false,
    isBodyweight:
      patch.isBodyweight !== undefined ? patch.isBodyweight : current.isBodyweight ?? false,
    note: patch.note !== undefined ? patch.note : current.note,
  };
  await workoutsStore.updateSet(exerciseId, index, updated);
};

const removeSet = async (exerciseId: string, index: number) => {
  await workoutsStore.removeSet(exerciseId, index);
};

const recommendations = (exerciseId: string) => {
  const rec = workoutsStore.getRecommendations(exerciseId);
  const chips: Array<{ label: string; type: 'default' | 'success' | 'warning' }> = [];
  if (rec.decrease !== null) chips.push({ label: `− ${formatWeight(rec.decrease)}`, type: 'warning' });
  if (rec.same !== null) chips.push({ label: `Как было ${formatWeight(rec.same)}`, type: 'default' });
  if (rec.increase !== null) chips.push({ label: `+ ${formatWeight(rec.increase)}`, type: 'success' });
  return chips;
};

const formatWeight = (value: number) => `${value.toFixed(1)} кг`;

const previousSummary = (exerciseId: string) => {
  const latest = workoutsStore.history.find((workout) =>
    workout.items.some((item) => item.exerciseId === exerciseId),
  );
  if (!latest) return '—';
  const item = latest.items.find((entry) => entry.exerciseId === exerciseId);
  if (!item) return '—';
  return summarizeSets(item.sets);
};

const summarizeSets = (sets: SetEntry[]) =>
  sets
    .map((set) => `${set.weight ?? 'bw'}×${set.reps}${set.rpe ? `@${set.rpe}` : ''}`)
    .join(', ');

const totalVolume = computed(() =>
  items.value.reduce((acc, item) => acc + (item.volume ?? 0), 0).toFixed(0),
);

const isPr = (item: WorkoutItem) => {
  if (!item.estimated1RM) return false;
  const previous = workoutsStore.history
    .flatMap((workout) => workout.items)
    .filter((entry) => entry.exerciseId === item.exerciseId && entry.estimated1RM)
    .map((entry) => entry.estimated1RM ?? 0);
  if (!previous.length) return true;
  return item.estimated1RM > Math.max(...previous);
};

const openFinish = () => {
  if (!items.value.length) {
    message.warning('Добавьте хотя бы одно упражнение');
    return;
  }
  showFinish.value = true;
};

const finishWorkout = async () => {
  await workoutsStore.finishWorkout();
  showFinish.value = false;
  message.success('Тренировка сохранена');
  router.push('/history');
};
</script>

<style scoped>
.workout {
  padding: 16px;
}

.workout__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.workout__header h2 {
  margin: 0;
}

.exercise-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.prev {
  color: #6b7280;
  font-size: 13px;
}

.quick-input {
  display: flex;
  gap: 12px;
  margin: 12px 0;
}

.sets {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 12px;
}

.sets th,
.sets td {
  border-bottom: 1px solid #f0f0f0;
  padding: 8px;
  text-align: left;
}

.summary-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.summary-list li {
  margin-bottom: 12px;
}
</style>
