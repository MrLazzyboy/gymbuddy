import { defineStore } from 'pinia';
import type { User } from 'shared/types.js';
import api, { setAuthToken } from '../api/client';

interface AuthResponse {
  token: string;
  user: User;
}

export const useUserStore = defineStore('user', {
  state: () => ({
    profile: null as User | null,
    token: (typeof window !== 'undefined' && window.localStorage.getItem('gymbuddy_token')) || null,
    loading: false,
  }),
  actions: {
    setToken(token: string) {
      this.token = token;
      setAuthToken(token);
    },
    async ensureAuth(initData: string) {
      if (this.token && this.profile) {
        return;
      }
      if (initData) {
        await this.validateTelegram(initData);
      }
      if (this.token) {
        await this.fetchProfile();
      }
    },
    async validateTelegram(initData: string) {
      const { data } = await api.post<AuthResponse>('/auth/telegram/validate', { initData });
      this.setToken(data.token);
      this.profile = data.user;
    },
    async fetchProfile() {
      if (!this.token) {
        return;
      }
      this.loading = true;
      try {
        const { data } = await api.get<User>('/me');
        this.profile = data;
      } finally {
        this.loading = false;
      }
    },
  },
});
