import api from './api';

export const authService = {
  async register({ name, email, password }) {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      client_type: 'web',
    });
    return data;
  },

  async login({ email, password }) {
    const { data } = await api.post('/auth/login', {
      email,
      password,
      client_type: 'web',
    });
    return data;
  },

  async refresh() {
    const { data } = await api.post('/auth/refresh', {});
    return data;
  },

  async logout() {
    const { data } = await api.post('/auth/logout', {});
    return data;
  },

  async forgotPassword(email) {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword({ token, new_password }) {
    const { data } = await api.post('/auth/reset-password', { token, new_password });
    return data;
  },

  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },

  async checkHealth() {
    const { data } = await api.get('/health');
    return data;
  },
};
