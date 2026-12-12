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

export function getBackendUrl(): string {
  return (process.env.BACKEND_URL || 'http://localhost:8081').replace(/\/+$/, '');
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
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
    if (Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
      return null;
    }

    return parsed as AdminSession;
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(session: AdminSession): Promise<void> {
  const cookieStore = await cookies();
  const expiresAtMs = Date.parse(session.accessTokenExpiresAt);
  const maxAge = Number.isNaN(expiresAtMs)
    ? 60 * 15
    : Math.max(60, Math.floor((expiresAtMs - Date.now()) / 1000));

  cookieStore.set(ADMIN_SESSION_COOKIE, JSON.stringify(session), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
