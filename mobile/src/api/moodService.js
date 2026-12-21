import api from './client';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const moodService = {
  async createMood(payload) {
    const { data } = await api.post('/moods/', payload);
    return data;
  },
  async listMoods(params = {}) {
    const { data } = await api.get('/moods/', { params: cleanParams(params) });
    return data;
  },
  async getHistory(params = {}) {
    const { data } = await api.get('/moods/history', { params: cleanParams(params) });
    return data;
  },
  async getToday() {
    const { data } = await api.get('/moods/today');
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
