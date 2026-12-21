import api from './api';

export const moodService = {
  async createMood(payload) {
    const { data } = await api.post('/moods/', payload);
    return data;
  },

  async listMoods(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/moods/', { params: cleaned });
    return data;
  },

  async getHistory(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/moods/history', { params: cleaned });
    return data;
  },

  async getToday(targetDate) {
    const params = targetDate ? { target_date: targetDate } : {};
    const { data } = await api.get('/moods/today', { params });
    return data;
  },

  async getMood(moodId) {
    const { data } = await api.get(`/moods/${moodId}`);
    return data;
  },

  async updateMood(moodId, payload) {
    const { data } = await api.put(`/moods/${moodId}`, payload);
    return data;
  },

  async deleteMood(moodId) {
    const { data } = await api.delete(`/moods/${moodId}`);
    return data;
  },
};
