import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    component: () => import('./views/Home.vue'),
  },
  {
    path: '/workout',
    component: () => import('./views/Workout.vue'),
  },
  {
    path: '/history',
    component: () => import('./views/History.vue'),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
