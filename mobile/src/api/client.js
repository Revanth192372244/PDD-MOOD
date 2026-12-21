import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { tokenStorage } from '../utils/storage';

function resolveDefaultBaseUrl() {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  // Infer host PC LAN IP from Expo dev server hostUri when running in Expo Go
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    '';
  const hostIp = hostUri.split(':')[0];
  if (hostIp && hostIp !== 'localhost' && hostIp !== '127.0.0.1') {
    return `http://${hostIp}:8000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000/api';
  }
  return 'http://localhost:8000/api';
}

let currentBaseUrl = resolveDefaultBaseUrl();
let accessTokenCache = null;
let authFailureHandler = null;
let isRefreshing = false;
let pendingQueue = [];

export function getApiBaseUrl() {
  return currentBaseUrl;
}

export function getDefaultApiBaseUrl() {
  return resolveDefaultBaseUrl();
}

export async function initApiBaseUrl() {
  const saved = await tokenStorage.getApiBaseUrl();
  if (saved) {
    currentBaseUrl = saved;
    api.defaults.baseURL = saved;
  }
  return currentBaseUrl;
}

export async function setApiBaseUrl(url) {
  const cleaned = (url || resolveDefaultBaseUrl()).trim().replace(/\/+$/, '');
  currentBaseUrl = cleaned;
  api.defaults.baseURL = cleaned;
  await tokenStorage.saveApiBaseUrl(url ? cleaned : null);
  return currentBaseUrl;
}

export function setAccessTokenCache(token) {
  accessTokenCache = token || null;
}

export function setAuthFailureHandler(handler) {
  authFailureHandler = handler;
}

const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Platform': Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
  },
});

api.interceptors.request.use(async (config) => {
  config.baseURL = currentBaseUrl;
  const token = accessTokenCache || (await tokenStorage.getAccessToken());
  if (token && !config.headers.Authorization) {
    accessTokenCache = token;
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function resolvePendingQueue(error, newToken = null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newToken);
  });
  pendingQueue = [];
}

const AUTH_NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const requestUrl = originalRequest?.url || '';
    const isAuthEndpoint = AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.includes(path));

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefresh = await tokenStorage.getRefreshToken();
        if (!storedRefresh) {
          throw new Error('No refresh token stored');
        }
        const refreshRes = await axios.post(
          `${currentBaseUrl}/auth/refresh`,
          { refresh_token: storedRefresh },
          { timeout: 10000 }
        );
        const { access_token: newAccess, refresh_token: newRefresh } = refreshRes.data || {};
        if (!newAccess || !newRefresh) {
          throw new Error('Invalid refresh response');
        }
        accessTokenCache = newAccess;
        await tokenStorage.saveTokens(newAccess, newRefresh);
        resolvePendingQueue(null, newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return api(originalRequest);
      } catch (refreshError) {
        accessTokenCache = null;
        await tokenStorage.clearTokens();
        resolvePendingQueue(refreshError, null);
        if (typeof authFailureHandler === 'function') {
          authFailureHandler();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
