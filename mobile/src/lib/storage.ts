import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'imscca.token';
const USER_KEY = 'imscca.user';
const URL_KEY = 'imscca.apiUrl';
const CACHE_PREFIX = 'imscca.cache:';
const REMINDERS_KEY = 'imscca.reminders';

export async function getJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is best-effort; the app keeps working in memory.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export async function readToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return getJson<string | null>(TOKEN_KEY).then((v) => (typeof v === 'string' ? v : null));
  }
}

export async function writeToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    await setJson(TOKEN_KEY, token);
  }
}

export async function deleteToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // ignore
  }
  await removeKey(TOKEN_KEY);
}

export async function readCachedUser<T>(): Promise<T | null> {
  return getJson<T>(USER_KEY);
}

export async function writeCachedUser(user: unknown): Promise<void> {
  await setJson(USER_KEY, user);
}

export async function clearCachedUser(): Promise<void> {
  await removeKey(USER_KEY);
}

export async function readApiUrl(): Promise<string | null> {
  return AsyncStorage.getItem(URL_KEY).catch(() => null);
}

export async function writeApiUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(URL_KEY, url).catch(() => undefined);
}

export interface CacheEnvelope<T> {
  at: number;
  data: T;
}

export async function readCache<T>(key: string): Promise<CacheEnvelope<T> | null> {
  return getJson<CacheEnvelope<T>>(CACHE_PREFIX + key);
}

export async function writeCache<T>(key: string, data: T): Promise<void> {
  await setJson(CACHE_PREFIX + key, { at: Date.now(), data });
}

export async function clearCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const ours = keys.filter((k) => k.startsWith(CACHE_PREFIX));
    if (ours.length > 0) await AsyncStorage.multiRemove(ours);
  } catch {
    // ignore
  }
}

export async function readReminders(): Promise<Record<string, string>> {
  return (await getJson<Record<string, string>>(REMINDERS_KEY)) ?? {};
}

export async function writeReminders(map: Record<string, string>): Promise<void> {
  await setJson(REMINDERS_KEY, map);
}
