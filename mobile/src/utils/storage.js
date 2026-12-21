import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_KEY = 'sp_access_token';
const REFRESH_KEY = 'sp_refresh_token';
const API_URL_KEY = 'sp_api_base_url';

async function setItem(key, value) {
  if (Platform.OS === 'web') {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      // ignore storage errors on web
    }
    return;
  }
  if (value) {
    await SecureStore.setItemAsync(key, value);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

async function getItem(key) {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export const tokenStorage = {
  async saveTokens(accessToken, refreshToken) {
    await Promise.all([
      setItem(ACCESS_KEY, accessToken || null),
      setItem(REFRESH_KEY, refreshToken || null),
    ]);
  },

  async getAccessToken() {
    return getItem(ACCESS_KEY);
  },

  async getRefreshToken() {
    return getItem(REFRESH_KEY);
  },

  async clearTokens() {
    await Promise.all([setItem(ACCESS_KEY, null), setItem(REFRESH_KEY, null)]);
  },

  async saveApiBaseUrl(url) {
    await setItem(API_URL_KEY, url ? url.trim().replace(/\/+$/, '') : null);
  },

  async getApiBaseUrl() {
    return getItem(API_URL_KEY);
  },
};
