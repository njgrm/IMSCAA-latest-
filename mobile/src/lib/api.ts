import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import {
  deleteToken,
  readApiUrl,
  readCache,
  readToken,
  writeApiUrl,
  writeCache,
  writeToken,
} from './storage';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string };
export const DEFAULT_API_URL = extra.apiUrl || 'http://10.0.2.2/my-app-server';

let baseUrl = DEFAULT_API_URL;
let authToken: string | null = null;
let version = 0;
const listeners = new Set<() => void>();

function bump() {
  version += 1;
  listeners.forEach((listener) => listener());
}

export function useApiBaseVersion(): number {
  const [v, setV] = useState(version);
  useEffect(() => {
    const listener = () => setV(version);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return v;
}

export function normalizeBase(input: string): string {
  let value = input.trim();
  if (!value) return DEFAULT_API_URL;
  if (!/^https?:\/\//i.test(value)) value = 'http://' + value;
  value = value.replace(/\/+$/, '');
  return value;
}

export function getApiBase(): string {
  return baseUrl;
}

export function getAuthToken(): string | null {
  return authToken;
}

export async function initApi(): Promise<void> {
  const storedUrl = await readApiUrl();
  if (storedUrl) baseUrl = normalizeBase(storedUrl);
  authToken = await readToken();
  bump();
}

export async function setApiBase(input: string): Promise<string> {
  baseUrl = normalizeBase(input);
  await writeApiUrl(baseUrl);
  bump();
  return baseUrl;
}

export async function setAuthToken(token: string | null): Promise<void> {
  authToken = token;
  if (token) await writeToken(token);
  else await deleteToken();
  bump();
}

let unauthorizedHandler: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  payload?: unknown;

  constructor(status: number, message: string, code?: string, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export type ParamValue = string | number | boolean | null | undefined;
export type Params = Record<string, ParamValue>;

export function buildQuery(params?: Params): string {
  if (!params) return '';
  const pairs: string[] = [];
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  });
  return pairs.length > 0 ? `?${pairs.join('&')}` : '';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  timeoutMs?: number;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, timeoutMs = 20000, auth = true } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
    // Fallback for Apache installations that strip Authorization.
    headers['X-IMSCCA-Token'] = authToken;
  }

  let response: Response;
  try {
    response = await fetch(baseUrl + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    throw new ApiError(0, 'Network unavailable. Check the server address and your connection.', 'NETWORK_ERROR', error);
  } finally {
    clearTimeout(timer);
  }

  if (auth && response.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const record = (payload ?? {}) as { error?: string; message?: string; code?: string };
    throw new ApiError(response.status, record.error || record.message || `Request failed (${response.status}).`, record.code, payload);
  }

  if (typeof payload === 'string') {
    throw new ApiError(500, 'The server returned an unexpected response. Check that the backend is deployed correctly.', 'BAD_RESPONSE', payload);
  }

  return (payload ?? ({} as T)) as T;
}

export function apiGet<T>(path: string, params?: Params): Promise<T> {
  return apiRequest<T>(path + buildQuery(params));
}

export function apiPost<T>(path: string, body: unknown, opts: Omit<RequestOptions, 'method' | 'body'> = {}): Promise<T> {
  return apiRequest<T>(path, { ...opts, method: 'POST', body });
}

export function apiDelete<T>(path: string, params?: Params): Promise<T> {
  return apiRequest<T>(path + buildQuery(params), { method: 'DELETE' });
}

export interface CachedResult<T> {
  data: T;
  cached: boolean;
  cachedAt?: number;
}

export async function apiGetCached<T>(path: string, params?: Params): Promise<CachedResult<T>> {
  const query = buildQuery(params);
  const url = path + query;
  const cacheKey = url;

  try {
    const data = await apiGet<T>(path, params);
    await writeCache(cacheKey, data);
    return { data, cached: false };
  } catch (error) {
    const canFallback = error instanceof ApiError && (error.status === 0 || error.status >= 500);
    if (!canFallback) throw error;
    const cached = await readCache<T>(cacheKey);
    if (cached) return { data: cached.data, cached: true, cachedAt: cached.at };
    throw error;
  }
}

export function resolveAsset(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${baseUrl}/${path.replace(/^\/+/, '')}`;
}

export async function pingServer(url?: string): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const target = normalizeBase(url || baseUrl);
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(`${target}/get_current_user.php`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    if (response.status === 401 || response.status === 200) {
      return { ok: true, message: 'Server reachable', latencyMs };
    }
    return { ok: true, message: `Server responded (${response.status})`, latencyMs };
  } catch {
    return { ok: false, message: 'Could not reach the server. Confirm Apache is running and the URL is correct.', latencyMs: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}
