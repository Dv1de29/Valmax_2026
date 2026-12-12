import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Storage } from 'redux-persist';

/**
 * On-device key-value storage backed by AsyncStorage (works in Expo Go, no native build).
 * Not encrypted: never store passwords or tokens here.
 */

/** redux-persist adapter. AsyncStorage already speaks redux-persist's promise API. */
export const reduxPersistStorage: Storage = AsyncStorage;

/**
 * Typed helpers for one-off values that don't belong in Redux (e.g. a cache blob).
 * Prefer a persisted Redux slice for anything the UI reads.
 */
export const storage = {
  async get<T>(key: string): Promise<T | null> {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  set<T>(key: string, value: T): Promise<void> {
    return AsyncStorage.setItem(key, JSON.stringify(value));
  },
  remove(key: string): Promise<void> {
    return AsyncStorage.removeItem(key);
  },
};
