import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody } from './types';

export const BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

const NO_REFRESH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout', '/auth/invite'];

function dispatchBlock(error: AxiosError<ApiErrorBody>): boolean {
  const body = error.response?.data?.error;
  if (body?.code !== 'ACCOUNT_DISABLED' && body?.code !== 'ORG_DISABLED') {
    return false;
  }
  const details = (body.details ?? {}) as Record<string, unknown>;
  window.dispatchEvent(new CustomEvent('auth:blocked', {
    detail: { code: body.code, ...details },
  }));
  return true;
}

let refreshing: Promise<string | null> | null = null;

export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= axios
    .post(`${BASE_URL}/auth/refresh`, null, { withCredentials: true })
    .then((response) => {
      accessToken = response.data.accessToken;
      return accessToken;
    })
    .catch((error) => {
      accessToken = null;
      if (axios.isAxiosError<ApiErrorBody>(error)) {
        dispatchBlock(error);
      }
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as RetriableConfig | undefined;
    const url = config?.url ?? '';
    if (dispatchBlock(error)) {
      return Promise.reject(error);
    }

    const canRefresh = error.response?.status === 401
      && config
      && !config._retried
      && !NO_REFRESH_ENDPOINTS.some((ep) => url.includes(ep));

    if (!canRefresh) {
      return Promise.reject(error);
    }

    config._retried = true;
    const token = await refreshAccessToken();
    if (!token) {
      window.dispatchEvent(new CustomEvent('auth:logout'));
      return Promise.reject(error);
    }
    config.headers.Authorization = `Bearer ${token}`;
    return api(config);
  }
);

export default api;
