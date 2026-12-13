import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Local persistence for map progress. AsyncStorage is the device store on iOS / Android and window.localStorage
 * on web. Failures (no storage, server render, corrupt JSON) are swallowed: progress is a nice-to-have.
 */
export const STORAGE_KEYS = {
  /** Walked trail + "Unlock 100 %" flag (client-side discovery). */
  trail: 'valmax-map/trail/v1',
  /** Demo backend state: unlocked zones, XP, quests, packages (a real backend persists these itself). */
  mockState: 'valmax-map/mock-state/v1',
  sellyIntro: 'valmax-map/selly-intro/v1',
  restaurantReviews: 'valmax-map/restaurant-reviews/v1',
} as const;

export async function loadJson<T>(key: string, isValid: (v: unknown) => v is T): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: keep playing in memory
  }
}

export async function removeJson(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch {}
}
