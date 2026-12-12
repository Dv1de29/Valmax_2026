import { NextResponse } from 'next/server';
import { getBackendUrl, setAdminSessionCookie, type AdminSession } from '@/lib/adminSession';

interface BackendAuthResponse {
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
  message?: string;
  error?: string;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? '').trim();
    const password = String(body?.password ?? '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const backendUrl = getBackendUrl();
    let backendRes: Response;
    try {
      backendRes = await fetch(`${backendUrl}/api/auth/admin-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
      });
    } catch {
      return NextResponse.json(
        { error: `Cannot reach backend authentication service at ${backendUrl}.` },
        { status: 502 },
      );
    }

    const data = (await backendRes.json().catch(() => ({}))) as BackendAuthResponse;

    if (!backendRes.ok) {
      const errorMessage =
        backendRes.status === 403
          ? data.message || 'This account is not an admin account.'
          : data.message || data.error || 'Email or password is incorrect.';
      return NextResponse.json({ error: errorMessage }, { status: backendRes.status });
    }

    if (!data.user || data.user.role !== 'ADMIN') {
      if (data.refreshToken) {
        await fetch(`${backendUrl}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: data.refreshToken }),
        }).catch(() => {});
      }
      return NextResponse.json(
        { error: 'This account is not an admin account.' },
        { status: 403 },
      );
    }

    if (!data.accessToken || !data.accessTokenExpiresAt || !data.refreshToken) {
      return NextResponse.json({ error: 'Invalid authentication response from backend.' }, { status: 502 });
    }

    const session: AdminSession = {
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

    await setAdminSessionCookie(session);
    return NextResponse.json({ user: session.user });
  } catch {
    return NextResponse.json({ error: 'Invalid login request payload.' }, { status: 400 });
  }
}
