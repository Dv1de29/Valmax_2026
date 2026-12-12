const KEYS = {
  accessToken: 'valmax.accessToken',
  refreshToken: 'valmax.refreshToken',
} as const;

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface TokenStorage {
  /** Both tokens, or `null` when signed out. */
  load(): Promise<StoredTokens | null>;
  save(tokens: StoredTokens): Promise<void>;
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  clear(): Promise<void>;
}

/**
 * Token storage over any key-value store, with an in-memory cache so the API client
 * doesn't hit the Keychain on every request.
 */
export function createTokenStorage(store: KeyValueStore): TokenStorage {
  // `undefined` = not read yet; `null` = read, nothing stored.
  let cached: StoredTokens | null | undefined;

  async function load(): Promise<StoredTokens | null> {
    if (cached !== undefined) return cached;
    const [accessToken, refreshToken] = await Promise.all([
      store.get(KEYS.accessToken),
      store.get(KEYS.refreshToken),
    ]);
    cached = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    return cached;
  }

  return {
    load,
    async save(tokens) {
      cached = tokens;
      await Promise.all([
        store.set(KEYS.accessToken, tokens.accessToken),
        store.set(KEYS.refreshToken, tokens.refreshToken),
      ]);
    },
    async getAccessToken() {
      return (await load())?.accessToken ?? null;
    },
    async getRefreshToken() {
      return (await load())?.refreshToken ?? null;
    },
    async clear() {
      cached = null;
      await Promise.all([store.remove(KEYS.accessToken), store.remove(KEYS.refreshToken)]);
    },
  };
}
