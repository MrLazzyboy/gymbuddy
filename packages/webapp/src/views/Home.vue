<template>
  <div class="home">
    <n-space vertical size="large">
      <n-card>
        <n-space vertical size="large">
          <div class="header">
            <h1>GymBuddy</h1>
            <p>Быстрый дневник тренировок с мини-апом</p>
          </div>
          <n-space>
            <n-button type="primary" size="large" @click="goTo('today')">Сегодня</n-button>
            <n-button size="large" @click="goTo('yesterday')">Вчера</n-button>
            <n-button ghost size="large" @click="goHistory">История</n-button>
          </n-space>
          <n-button v-if="hasDraft" type="success" secondary @click="continueDraft">
            Продолжить черновик
          </n-button>
        </n-space>
      </n-card>
      <n-card v-if="recentWorkouts.length">
        <template #header>Последние тренировки</template>
        <n-space vertical>
          <div v-for="workout in recentWorkouts" :key="workout.id" class="workout-item">
            <strong>{{ workout.date }}</strong>
            <ul>
              <li v-for="item in workout.items.slice(0, 3)" :key="item.exerciseId">
                {{ item.exerciseName }} — {{ summarizeSets(item.sets) }}
              </li>
            </ul>
          </div>
        </n-space>
      </n-card>
    </n-space>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { NButton, NCard, NSpace } from 'naive-ui';
import { useUserStore } from '../store/user';
import { useWorkoutsStore } from '../store/workouts';
import { getInitData } from '../telegram/initData';

const router = useRouter();
const userStore = useUserStore();
const workoutsStore = useWorkoutsStore();

const today = new Date().toISOString().slice(0, 10);
const yesterdayDate = new Date();
yesterdayDate.setDate(yesterdayDate.getDate() - 1);
const yesterday = yesterdayDate.toISOString().slice(0, 10);

onMounted(async () => {
  await userStore.ensureAuth(getInitData());
  await workoutsStore.loadHistory();
  await workoutsStore.ensureDraft(today);
  workoutsStore.syncQueue();
});

const hasDraft = computed(() => workoutsStore.hasDraft);
const recentWorkouts = computed(() => workoutsStore.history.slice(0, 3));

const goTo = (target: 'today' | 'yesterday') => {
  const date = target === 'today' ? today : yesterday;
  router.push({ path: '/workout', query: { date } });
};

const continueDraft = () => {
  router.push({ path: '/workout', query: { date: workoutsStore.draft?.date ?? today } });
};

const goHistory = () => {
  router.push('/history');
};

const summarizeSets = (sets: Array<{ weight: number | null; reps: number }>) =>
  sets
    .slice(0, 3)
    .map((set) => `${set.weight ?? 'bw'}×${set.reps}`)
    .join(', ');
</script>

<style scoped>
.home {
  padding: 16px;
}

.header h1 {
  margin: 0;
  font-size: 28px;
}

.header p {
  margin: 4px 0 0;
  color: #6b7280;
}

.workout-item {
  border-bottom: 1px solid #f0f0f0;
  padding: 8px 0;
}

.workout-item ul {
  margin: 4px 0 0;
  padding-left: 20px;
  color: #4b5563;
}
</style>
