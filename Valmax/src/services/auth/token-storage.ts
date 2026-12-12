import * as SecureStore from 'expo-secure-store';

import { createTokenStorage, type KeyValueStore } from './token-storage.shared';

/**
 * iOS Keychain / Android Keystore. Tokens live ONLY here: never in Redux or AsyncStorage.
 * (Web uses `token-storage.web.ts`.)
 */
const secureStore: KeyValueStore = {
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
  remove: (key) => SecureStore.deleteItemAsync(key),
};

export const tokenStorage = createTokenStorage(secureStore);
export type { StoredTokens, TokenStorage } from './token-storage.shared';
