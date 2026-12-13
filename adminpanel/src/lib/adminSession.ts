import { cookies } from 'next/headers';

export interface AdminUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: 'ADMIN';
}

export interface AdminSession {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  user: AdminUser;
}

export const ADMIN_SESSION_COOKIE = 'bpif_admin_session';
const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7;
const REFRESH_CACHE_TTL_MS = 60_000;

interface CachedRefresh {
  session: AdminSession;
  cachedAtMs: number;
}

/**
 * Deduplicates concurrent refreshes and bridges Server Component -> Route Handler refreshes.
 * Next.js Server Components cannot mutate cookies; caching the rotated session by the old
 * refresh token prevents concurrent `/api/tasks` + `/api/profiles` calls from reusing a
 * rotated token and triggering backend refresh-token reuse revocation.
 */
const inFlightRefreshes = new Map<string, Promise<AdminSession | null>>();
const refreshedByOldToken = new Map<string, CachedRefresh>();

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/+$/, '');
}

async function performRefresh(oldRefreshToken: string): Promise<AdminSession | null> {
  try {
    const res = await fetch(`${getBackendUrl()}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: oldRefreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {
      accessToken?: string;
      accessTokenExpiresAt?: string;
      refreshToken?: string;
      user?: {
        id: string;
        email: string;
        username: string;
        displayName: string;
        role: string;
      };
    };
    if (
      !data.accessToken ||
      !data.accessTokenExpiresAt ||
      !data.refreshToken ||
      !data.user ||
      data.user.role !== 'ADMIN'
    ) {
      return null;
    }

    const refreshed: AdminSession = {
      accessToken: data.accessToken,
      accessTokenExpiresAt: data.accessTokenExpiresAt,
      refreshToken: data.refreshToken,
      user: {
        id: data.user.id,
        email: data.user.email,
        username: data.user.username,
        displayName: data.user.displayName,
        role: 'ADMIN',
      },
    };

    refreshedByOldToken.set(oldRefreshToken, { session: refreshed, cachedAtMs: Date.now() });
    // Prune stale entries so the map never grows unbounded.
    const cutoff = Date.now() - REFRESH_CACHE_TTL_MS;
    for (const [key, entry] of refreshedByOldToken.entries()) {
      if (entry.cachedAtMs < cutoff) refreshedByOldToken.delete(key);
    }

    return refreshed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!raw) return null;

  let parsed: Partial<AdminSession>;
  try {
    parsed = JSON.parse(raw) as Partial<AdminSession>;
  } catch {
    return null;
  }

  if (
    !parsed ||
    typeof parsed.accessToken !== 'string' ||
    typeof parsed.accessTokenExpiresAt !== 'string' ||
    !parsed.user ||
    parsed.user.role !== 'ADMIN'
  ) {
    return null;
  }

  const expiresAtMs = Date.parse(parsed.accessTokenExpiresAt);
  if (!Number.isNaN(expiresAtMs) && expiresAtMs > Date.now() + 15_000) {
    return parsed as AdminSession;
  }

  // Access token expired (15 min TTL) — silently rotate using the 7-day refresh token.
  if (typeof parsed.refreshToken !== 'string' || !parsed.refreshToken) {
    return null;
  }

  const oldRefreshToken = parsed.refreshToken;
  const cached = refreshedByOldToken.get(oldRefreshToken);
  let refreshed: AdminSession | null;

  if (cached && Date.now() - cached.cachedAtMs < REFRESH_CACHE_TTL_MS) {
    refreshed = cached.session;
  } else {
    let pending = inFlightRefreshes.get(oldRefreshToken);
    if (!pending) {
      pending = performRefresh(oldRefreshToken).finally(() => {
        inFlightRefreshes.delete(oldRefreshToken);
      });
      inFlightRefreshes.set(oldRefreshToken, pending);
    }
    refreshed = await pending;
  }

  if (!refreshed) {
    return null;
  }

  try {
    await setAdminSessionCookie(refreshed);
  } catch {
    // Server Components cannot mutate cookies; Route Handlers persist the refreshed cookie on next call.
  }
  return refreshed;
}

export async function setAdminSessionCookie(session: AdminSession): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, JSON.stringify(session), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SEVEN_DAYS_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
