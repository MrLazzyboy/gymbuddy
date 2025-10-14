<template>
  <div class="history">
    <header class="history__header">
      <h2>История</h2>
      <n-button tertiary @click="goHome">Домой</n-button>
    </header>
    <n-space vertical size="large">
      <n-card v-for="workout in workouts" :key="workout.id" @click="openWorkout(workout.date)">
        <template #header>
          <div class="card-header">
            <strong>{{ workout.date }}</strong>
            <n-tag size="small" :type="workout.status === 'done' ? 'success' : 'warning'">
              {{ workout.status === 'done' ? 'Готово' : 'Черновик' }}
            </n-tag>
          </div>
        </template>
        <ul>
          <li v-for="item in workout.items.slice(0, 3)" :key="item.exerciseId">
            {{ item.exerciseName }} — {{ summarizeSets(item.sets) }}
          </li>
        </ul>
      </n-card>
    </n-space>
    <n-empty v-if="!workouts.length" description="Тренировки ещё не сохранены" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { NButton, NCard, NSpace, NTag, NEmpty } from 'naive-ui';
import type { SetEntry } from 'shared/types.js';
import { useWorkoutsStore } from '../store/workouts';

const router = useRouter();
const workoutsStore = useWorkoutsStore();

onMounted(async () => {
  await workoutsStore.loadHistory();
});

const workouts = computed(() => workoutsStore.history);

const summarizeSets = (sets: SetEntry[]) =>
  sets
    .map((set) => `${set.weight ?? 'bw'}×${set.reps}${set.rpe ? `@${set.rpe}` : ''}`)
    .join(', ');

const openWorkout = (date: string) => {
  router.push({ path: '/workout', query: { date } });
};

const goHome = () => {
  router.push('/');
};
</script>

<style scoped>
.history {
  padding: 16px;
}

.history__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

ul {
  margin: 0;
  padding-left: 20px;
}
</style>
