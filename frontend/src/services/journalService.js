import api from './api';

export const journalService = {
  async createJournal(payload) {
    const { data } = await api.post('/journals/', payload);
    return data;
  },

  async listJournals(params = {}) {
    const cleaned = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/journals/', { params: cleaned });
    return data;
  },

  async getJournal(journalId) {
    const { data } = await api.get(`/journals/${journalId}`);
    return data;
  },

  async updateJournal(journalId, payload) {
    const { data } = await api.put(`/journals/${journalId}`, payload);
    return data;
  },

  async deleteJournal(journalId) {
    const { data } = await api.delete(`/journals/${journalId}`);
    return data;
  },
};
