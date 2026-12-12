import AsyncStorage from '@react-native-async-storage/async-storage';

import { createTokenStorage, type KeyValueStore } from './token-storage.shared';

/**
 * Web has no secure enclave (`expo-secure-store` is native-only), so tokens go to
 * browser storage. Acceptable for dev/preview builds of the web app.
 */
const browserStore: KeyValueStore = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
};

export const tokenStorage = createTokenStorage(browserStore);
export type { StoredTokens, TokenStorage } from './token-storage.shared';
