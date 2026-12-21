import api from './client';

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
}

export const journalService = {
  async createJournal(payload) {
    const { data } = await api.post('/journals/', payload);
    return data;
  },
  async listJournals(params = {}) {
    const { data } = await api.get('/journals/', { params: cleanParams(params) });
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
