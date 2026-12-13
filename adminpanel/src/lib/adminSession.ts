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

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || 'http://localhost:8080').replace(/\/+$/, '');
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

  try {
    const res = await fetch(`${getBackendUrl()}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: parsed.refreshToken }),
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

    try {
      await setAdminSessionCookie(refreshed);
    } catch {
      // Server Components cannot mutate cookies; Route Handlers will persist the refreshed cookie.
    }
    return refreshed;
  } catch {
    return null;
  }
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
