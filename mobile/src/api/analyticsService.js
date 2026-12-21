import api from './client';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const analyticsService = {
  async getOverview(params = {}) {
    const { data } = await api.get('/analytics/overview', { params: cleanParams(params) });
    return data;
  },
  async getDistribution(params = {}) {
    const { data } = await api.get('/analytics/mood-distribution', { params: cleanParams(params) });
    return data;
  },
  async getTrends(params = {}) {
    const { data } = await api.get('/analytics/trends', { params: cleanParams(params) });
    return data;
  },
};
