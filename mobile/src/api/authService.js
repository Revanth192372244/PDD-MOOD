import api from './client';
import { tokenStorage } from '../utils/storage';

export const authService = {
  async register({ name, email, password }) {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      client_type: 'mobile',
    });
    return data;
  },

  async login({ email, password }) {
    const { data } = await api.post('/auth/login', {
      email,
      password,
      client_type: 'mobile',
    });
    return data;
  },

  async refresh(refreshToken) {
    const { data } = await api.post('/auth/refresh', {
      refresh_token: refreshToken,
    });
    return data;
  },

  async logout() {
    const rt = await tokenStorage.getRefreshToken();
    const { data } = await api.post('/auth/logout', { refresh_token: rt || null });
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
