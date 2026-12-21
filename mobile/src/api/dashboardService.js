import api from './client';

export const dashboardService = {
  async getSummary() {
    const { data } = await api.get('/dashboard/summary');
    return data;
  },
  async getRecentMoods(limit = 5) {
    const { data } = await api.get('/dashboard/recent-moods', { params: { limit } });
    return data;
  },
  async getRecentJournals(limit = 3) {
    const { data } = await api.get('/dashboard/recent-journals', { params: { limit } });
    return data;
  },
  async getInsights() {
    const { data } = await api.get('/dashboard/insights');
    return data;
  },
};
